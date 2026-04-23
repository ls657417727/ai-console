// @ts-nocheck
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@gce/ui";
import { useToast } from "@/hooks/use-toast";
import { retryKnowledgeFileApi, subUploadLibFile } from "./api";
import { captureAndAlertRequestErrorHoc } from "@/servers/request/request";
import { ChevronLeft } from "lucide-react";
import { useEffect, useRef, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useParams, useRouter } from "@tanstack/react-router";
import FileUploadStep1 from "./components/FileUploadStep1";
import FileUploadStep2, { type Step2PersistState } from "./components/FileUploadStep2";
import FileUploadStep4 from "./components/FileUploadStep4";
import PreviewResult from "./components/PreviewResult";
import { LoadingIcon } from "@/components/bs-icons/loading";
import { useAuth } from "@/context/auth-provider";
import StepHeader from "@/components/common/step-header";
import FixedActionBar from "@/components/common/fixed-action-bar";
import { ViewLayout } from "@/components/layout/view-layout";
import BreadcrumbComp from "@/components/breadcrumb";

export default function FilesUpload() {
  const { t } = useTranslation('knowledge');
  const steps = [
    { key: 1, label: t('uploadFile') },
    { key: 2, label: t('segmentStrategy') },
    { key: 3, label: t('textComparison') },
    { key: 4, label: t('dataProcessing') },
  ];
  const navigate = useNavigate();
  const location = useLocation();
  const router = useRouter();
  const { activeSpace } = useAuth();
  const { id: knowledgeId } = useParams({ from: '/_authenticated/space/resource/knowledge/upload/$id' }); // 从路由获取知识库ID
  const { message } = useToast();

  const renderStepHeader = () => (
    <StepHeader steps={steps} currentStep={currentStep} />
  );

  // 正常模式专属状态（无调整模式相关判断）
  const [currentStep, setCurrentStep] = useState(1); // 初始步骤：1（上传文件）
  const [resultFiles, setResultFiles] = useState([]); // 上传的文件列表
  const [segmentRules, setSegmentRules] = useState(null); // 分段策略配置
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNextDisabled, setIsNextDisabled] = useState(false);
  const [repeatFiles, setRepeatFiles] = useState([]); // 重复文件提醒
  const [retryLoad, setRetryLoad] = useState(false);

  // 关键新增：托管 Step2 的持久化状态
  const [step2PersistState, setStep2PersistState] = useState<Step2PersistState | undefined>();

  // Ref管理
  const fileUploadStep2Ref = useRef(null); // Step2（分段策略）组件引用
  const _tempConfigRef = useRef({}); // 临时存储API配置
  const submittingRef = useRef(false); // 防止重复提交
  const repeatCallBackRef = useRef(() => setCurrentStep(4)); // 重复文件处理后跳转步骤（4：数据处理）

  // 关键新增：接收 Step2 的状态更新，保存到父组件
  const handleStep2StateChange = useCallback((state: Step2PersistState) => {
    setStep2PersistState(state);
  }, []);

  // 步骤1：文件上传完成，跳转步骤2
  const handleStep1Next = (files) => {
    setResultFiles(files);
    setCurrentStep(2);
  };

  // 步骤2：分段策略完成，接收配置并跳转步骤3
  const handleStep2Next = (step, config) => {
    if (config) {
      setSegmentRules(config);
    }
    setCurrentStep(3); // 固定跳步骤3（原文对比）
  };

  // 步骤3：原文对比回调，控制下一步按钮禁用状态
  const handlePreviewResult = (isSuccess) => {
    if (currentStep === 3) {
      console.log('Update button status:', { isSuccess, currentStep });
      setIsNextDisabled(!isSuccess);
    }
  };

  // 下一步：按当前步骤跳转
  const handleNext = () => {
    switch (currentStep) {
      case 2: // 步骤2→步骤3（分段→对比）
        if (fileUploadStep2Ref.current) {
          fileUploadStep2Ref.current.handleNext();
        }
        break;
      case 3: // 步骤3→步骤4（对比→处理）
        if (segmentRules) {
          handleSave(segmentRules); // 保存配置
        }
        break;
      default:
        break;
    }
  };

  // 上一步：按当前步骤回退
  const handleBack = () => {
    switch (currentStep) {
      case 1:
        router.history.back(); // 步骤1回退：返回知识库列表
        break;
      case 2:
        setCurrentStep(1); // 步骤2→步骤1
        break;
      case 3:
        setCurrentStep(2); // 步骤3→步骤2
        break;
      case 4:
        setCurrentStep(3); // 步骤4→步骤3
        break;
      default:
        break;
    }
  };

  // API：保存分段策略配置（正常模式专属）
  const handleSave = (_config) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);

    /**
     * 将 UI 可见的换行转义("\\n")还原为真实换行("\n")
     */
    const normalizeSeparators = (arr) =>
      (arr || []).map((s) =>
        typeof s === 'string' ? s.replace(/\\n/g, '\n') : s
      );

    // 正常模式API参数格式
    const apiConfig = {
      knowledge_id: Number(_config.rules.knowledgeId || knowledgeId),
      separator: normalizeSeparators(_config.rules.separator),
      separator_rule: _config.rules.separatorRule,
      chunk_size: _config.rules.chunkSize,
      chunk_overlap: _config.rules.chunkOverlap,
      file_list: _config.rules.fileList.map(item => ({
        file_path: item.filePath,
        excel_rule: _config.applyEachCell ? item.excelRule : _config.cellGeneralConfig
      })),
      retain_images: _config.rules.retainImages,
      enable_formula: _config.rules.enableFormula,
      force_ocr: _config.rules.forceOcr,
      fileter_page_header_footer: _config.rules.pageHeaderFooter
    };

    captureAndAlertRequestErrorHoc(subUploadLibFile(apiConfig, activeSpace?.id).then(res => {
      const _repeatFiles = res.filter(e => e.status === 3);
      // 先回填后端文件ID，保证第4步轮询时拿到真实fileId
      setResultFiles(files => files.map((file, index) => ({
        ...file,
        fileId: res[index]?.id
      })));
      if (_repeatFiles.length) {
        setRepeatFiles(_repeatFiles);
      } else {
        message({ variant: 'success', description: t('addSuccess') });
        setCurrentStep(4);
      }
    }).finally(() => {
      submittingRef.current = false;
      setIsSubmitting(false);
    }));

    _tempConfigRef.current = apiConfig;
  };

  // API：步骤1直接用默认配置保存（正常模式专属）
  const handleSaveByDefaultConfig = async (_config) => {
    _tempConfigRef.current = _config ?? {};
    await captureAndAlertRequestErrorHoc(subUploadLibFile(_config, activeSpace?.id).then(res => {
      const _repeatFiles = res.filter(e => e.status === 3);
      if (_repeatFiles.length) {
        setRepeatFiles(_repeatFiles);
        repeatCallBackRef.current = () => router.history.back();
      } else {
        message({ variant: 'success', description: t('addSuccess') });
        router.history.back();
      }
    }));
  };

  // API：重试重复文件（覆盖上传）
  const handleRetry = (objs) => {
    setRetryLoad(true);
    const resolvedKnowledgeId = Number(
      _tempConfigRef.current?.knowledge_id ??
      _tempConfigRef.current?.knowledgeId ??
      knowledgeId
    );
    const params = {
      knowledge_id: resolvedKnowledgeId,
      separator: _tempConfigRef.current.separator,
      separator_rule: _tempConfigRef.current.separator_rule,
      chunk_size: _tempConfigRef.current.chunk_size,
      chunk_overlap: _tempConfigRef.current.chunk_overlap,
      file_objs: objs
    };

    captureAndAlertRequestErrorHoc(retryKnowledgeFileApi(params, activeSpace?.id).then(res => {
      setRepeatFiles([]);
      setRetryLoad(false);
      message({ variant: 'success', description: t('addSuccess') });
      console.log('currentStep', currentStep)
      if (currentStep === 1) {
        router.history.back();
        return;
      }
      repeatCallBackRef.current();
    }));
  };

  const breadcrumbList = [
    { name: t('backToKnowledgeBase'), to: () => router.history.back() },
  ]
  return (
    <ViewLayout
      header={
        <BreadcrumbComp list={breadcrumbList} className="mb-4" backUrl="/space/resource?type=knowledge" />
      }
    >
      {/* 顶部返回栏 */}
      <div className="pt-4 px-4">
        {/* 正常模式步骤条（4步） */}
        {renderStepHeader()}
      </div>

      {/* 步骤内容区域（正常模式专属步骤） */}
      <div className="flex flex-1 overflow-hidden px-4">
        <div className={currentStep === 2 || currentStep === 3 ? "w-full h-full overflow-hidden" : "w-full overflow-y-auto"}>
          <div className={currentStep === 2 || currentStep === 3 ? "h-full min-h-0" : "h-full"}>
            {/* 步骤1：文件上传（正常模式独有） */}
            {currentStep === 1 && (
              <FileUploadStep1
                onNext={handleStep1Next}
                onSave={handleSaveByDefaultConfig}
                kId={knowledgeId} // 传递知识库ID
                initialFiles={resultFiles}
              />
            )}
            {/* 步骤2：分段策略 - 仅新增2个props传递 */}
            {currentStep === 2 && (
              <div className={currentStep === 2 ? "block h-full min-h-0 overflow-hidden" : "hidden"}>
                <FileUploadStep2
                  ref={fileUploadStep2Ref}
                  step={currentStep}
                  resultFiles={resultFiles}
                  isSubmitting={isSubmitting}
                  onNext={handleStep2Next}
                  onPrev={handleBack}
                  kId={knowledgeId}
                  persistState={step2PersistState} // 新增：传递保存的状态
                  onPersistStateChange={handleStep2StateChange} // 新增：传递状态更新回调
                />
              </div>
            )}


            {/* 步骤3：原文对比 */}
            {currentStep === 3 && segmentRules && (
              <div className="block h-full min-h-0 overflow-hidden pb-14"> {/* 第三步显示时，第二步被隐藏但不卸载 */}
                <PreviewResult
                  rules={segmentRules.rules}
                  resultFiles={resultFiles}
                  handlePreviewResult={handlePreviewResult}
                  onPrev={handleBack}
                  onNext={() => {
                    handleSave(segmentRules);
                  }}
                  onDeleteFile={(filePath) => {
                    setSegmentRules(prev => (
                      {
                        ...prev,
                        rules: {
                          ...prev.rules,
                          fileList: prev.rules.fileList.filter(file => file.filePath !== filePath)
                        }
                      }
                    ))
                    setResultFiles(prev => (
                      prev.filter(file => file.file_path !== filePath)
                    ))
                  }}
                  step={currentStep}
                  previewCount={0}
                  applyEachCell={segmentRules.applyEachCell}
                  cellGeneralConfig={segmentRules.cellGeneralConfig}
                  kId={knowledgeId}
                  showPreview={true}
                />

                {/* 步骤3底部按钮 */}
                <FixedActionBar>
                  <Button variant="outline" onClick={handleBack}>
                    {t('previousStep')}
                  </Button>
                  <Button onClick={handleNext} disabled={isNextDisabled || isSubmitting || resultFiles.length === 0}>
                    {isSubmitting ? <LoadingIcon className="h-4 w-4 mr-1" /> : null}
                    {t('nextStep')}
                  </Button>
                </FixedActionBar>
              </div>
            )}


            {/* 步骤4：数据处理 */}
            {currentStep === 4 && (
              <FileUploadStep4 data={resultFiles} kId={knowledgeId} />
            )}
          </div>
        </div>
      </div>

      {/* 重复文件提醒弹窗（正常模式共用） */}
      <Dialog open={!!repeatFiles.length} onOpenChange={b => !b && setRepeatFiles([])}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t('modalTitle')}</DialogTitle>
            <DialogDescription>{t('modalMessage')}</DialogDescription>
          </DialogHeader>
          <ul className="overflow-y-auto max-h-[400px] py-2">
            {repeatFiles.map(el => (
              <li key={el.id} className="py-1 text-red-500 text-sm">{el.remark}</li>
            ))}
          </ul>
          <DialogFooter>
            <Button className="h-8" variant="outline" onClick={() => {
              setRepeatFiles([]);
              repeatCallBackRef.current();
            }}>
              {t('keepOriginal')}
            </Button>
            <Button className="h-8" disabled={retryLoad} onClick={() => handleRetry(repeatFiles)}>
              {retryLoad && <span className="loading loading-spinner loading-xs mr-1"></span>}
              {t('override')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ViewLayout>
  );
}
