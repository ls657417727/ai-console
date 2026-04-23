import { flowVersionCompatible } from "@/lib/flowCompatible";
import { extractRequestErrorMeta, isForbiddenAccessError } from "@/lib/request-error-meta";
import { Button, Spinner } from "@gce/ui";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ReactFlowProvider } from "@xyflow/react";
import Panne from "./Panne";
import useFlowStore from "./flowStore";
import { workflowGetFlowInfoByFlowIdGet, type VersionVO } from "@/servers";
import { useAuth } from "@/context/auth-provider";
import SelectSpacePlaceholder from "@/components/common/select-space-placeholder";
import { type WorkFlow, type WorkflowNode } from "./flow";
import { TabsProvider } from "@/contexts/tabsContext";

type FlowState = WorkFlow & {
  logo?: string;
  status?: number;
  flowType?: number;
  guideWord?: string;
  createdTime?: string;
  updatedTime?: string;
  data?: VersionVO["data"];
  version_list?: unknown[];
};
type CompatibleFlow = WorkFlow & {
  nodes: Array<{ data: WorkflowNode & Record<string, unknown> }>;
};

export default function FlowPage() {
  const params = useParams({ from: '/_authenticated/space/build/flow/$id' })
  const navigate = useNavigate()
  const { t } = useTranslation("flow")
  const id = params.id
  const flowId = Number(id)
  const { flow, setFlow, clearRunCache, clearNotifications } = useFlowStore()
  const [checking, setChecking] = useState(true)
  const [loadError, setLoadError] = useState<unknown | null>(null)
  const requestIdRef = useRef(0)
  const { activeSpace } = useAuth()

  const loadFlow = useCallback(async (): Promise<void> => {
    if (!activeSpace?.id || Number.isNaN(flowId)) {
      setFlow(null)
      setLoadError(new Error('invalid-flow-context'))
      setChecking(false)
      return
    }

    const requestId = ++requestIdRef.current
    setChecking(true)
    setLoadError(null)
    clearRunCache()

    const result = await workflowGetFlowInfoByFlowIdGet(flowId, {
      space_id: activeSpace.id,
    })
    if (requestId !== requestIdRef.current) return

    if (result.error) {
      const meta = extractRequestErrorMeta(result.error)
      if (meta.isCanceled) return
      setFlow(null)
      if (isForbiddenAccessError(result.error)) {
        navigate({ to: '/space/build', replace: true })
        return
      }
      setLoadError(result.error)
      setChecking(false)
      return
    }

    const response = result.data as VersionVO | undefined
    if (!response) {
      setFlow(null)
      setLoadError(new Error('empty-flow-data'))
      setChecking(false)
      return
    }

    const versionData = response.data as Partial<WorkFlow> | undefined
    if (versionData) {
      const _flow = response as VersionVO & Record<string, unknown>
      const nextFlow: FlowState = {
        ..._flow,
        id: String(_flow.id),
        description: _flow.description ?? "",
        nodes: versionData.nodes ?? [],
        edges: versionData.edges ?? [],
        viewport: versionData.viewport ?? {
          x: 0,
          y: 0,
          zoom: 1
        }
      }
      setFlow(nextFlow)
      setChecking(false)
      return
    }

    const fallbackFlow: FlowState = {
      ...(response as VersionVO & Record<string, unknown>),
      id: String(response.id),
      description: response.description ?? "",
      nodes: [],
      edges: [],
      viewport: {
        x: 0,
        y: 0,
        zoom: 1
      },
      version_list: []
    }
    setFlow(fallbackFlow)
    setChecking(false)
  }, [activeSpace?.id, clearRunCache, flowId, navigate, setFlow])

  useEffect(() => {
    void loadFlow()

    return () => {
      requestIdRef.current += 1
      setFlow(null)
      clearRunCache()
      clearNotifications()
    }
  }, [clearNotifications, clearRunCache, loadFlow, setFlow])

  const [copyFlow, preFlow] = useMemo<
    [WorkFlow | undefined, string | undefined]
  >(() => {
    if (flow?.id === id) {
      // const copyFlow = cloneDeep(flow)
      // 版本兼容
      const newFlow: WorkFlow = flowVersionCompatible(flow as CompatibleFlow)
      return [newFlow, JSON.stringify(newFlow || null)] as const
    }
    return [undefined, undefined] as const
  }, [flow, id])

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  if (Number.isNaN(flowId)) {
    return <div className="p-6">{t("missingFlowData")}</div>
  }

  if (checking) {
    return (
      <div className='flex h-[60vh] items-center justify-center'>
        <Spinner />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className='flex h-[60vh] flex-col items-center justify-center gap-4'>
        <div className='text-muted-foreground'>{t("detailLoadFailed")}</div>
        <Button variant='outline' onClick={() => void loadFlow()}>
          {t("retryLoad")}
        </Button>
      </div>
    )
  }

  if (!copyFlow || !preFlow) {
    return (
      <div className='flex h-[60vh] items-center justify-center'>
        <Spinner />
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 w-full">
      <ReactFlowProvider>
        <TabsProvider>
          <Panne flow={copyFlow} preFlow={preFlow} />
        </TabsProvider>
      </ReactFlowProvider>
    </div>
  );
}
