import { useToast } from "@/hooks/use-toast";
import { updateKnowledgeApi } from "../api";
import { captureAndAlertRequestErrorHoc } from "@/servers/request/request";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams, useRouter } from "@tanstack/react-router";
import ShadTooltip from "./ShadTooltipComponent";
import useKnowledgeStore from "../useKnowledgeStore";

interface HeaderProps {
  fileTitle: boolean;
  onBack?: () => void; // 添加回退回调
  showBackButton?: boolean; // 控制是否显示回退按钮
}

export default function Header({ fileTitle, onBack, showBackButton = true }: HeaderProps) {
  const [libInfo, setLibInfo] = useState({ name: '', desc: '' })
  const [open, setOpen] = useState(false)
  const { id } = useParams({ from: '/_authenticated/space/resource/knowledge/$id' })
  const { t } = useTranslation('knowledge')
  const navigate = useNavigate()
  const router = useRouter()

  useEffect(() => {
    // @ts-ignore
    const [libname, libdesc] = window.libname || [] // 临时记忆
    if (libname) {
      localStorage.setItem('libname', libname)
      localStorage.setItem('libdesc', libdesc)
    }
    const name = libname || localStorage.getItem('libname') || ''
    const desc = libdesc || localStorage.getItem('libdesc') || ''
    setLibInfo({ name, desc })
  }, [])

  // 默认的回退逻辑
  const handleBackDefault = () => {
    // 检查是否有历史记录可回退
    if (window.history.state && window.history.state.idx > 0) {
      router.history.back();
    } else {
      // 如果没有历史记录，回退到文件库首页
      navigate({
        to: '/space/resource',
        search: (prev) => ({ ...prev, type: 'knowledge' })
      });
    }
  }

  // 使用传入的回调或默认回调
  const handleBackClick = onBack || handleBackDefault;

  const { message } = useToast()
  const handleSave = (form: { name: string; desc: string }) => {
    captureAndAlertRequestErrorHoc(updateKnowledgeApi({
      knowledge_id: Number(id),
      name: form.name,
      description: form.desc
    })).then((res) => {
      if (!res) return
      // api
      setLibInfo(form)
      setOpen(false)
      message({ variant: 'success', description: t('saved') })
      localStorage.setItem('libname', form.name)
      localStorage.setItem('libdesc', form.desc)
    })
  }

  const { isEditable } = useKnowledgeStore();

  return (
    <div className="flex items-start h-14 z-30">
      {/* 回退按钮 - 根据 showBackButton 控制显示 */}
      {showBackButton && (
        <ShadTooltip content={t('back')} side="top">
          <button
            className="extra-side-bar-buttons w-[36px]"
            onClick={handleBackClick}
          >
            <ArrowLeft className="side-bar-button-size" />
          </button>
        </ShadTooltip>
      )}

      <div>
        <div className="group flex items-center">
          {fileTitle && (
            <span className="text-foreground text-sm font-black pl-4">
              {libInfo.name}
            </span>
          )}
          <div className="h-10"></div>
          {/* edit dialog */}
          {/* {isEditable ? <Dialog open={open} onOpenChange={setOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="group-hover:visible invisible disabled:pointer-events-auto">
                                <SquarePen className="w-4 h-4" />
                            </Button>
                        </DialogTrigger>
                        {
                            open && <KnowledgeBaseSettingsDialog
                                initialName={libInfo.name}
                                initialDesc={libInfo.desc}
                                onSave={handleSave}
                            />
                        }
                    </Dialog> : <div className="h-10"></div>} */}
        </div>
      </div>
    </div>
  )
}
