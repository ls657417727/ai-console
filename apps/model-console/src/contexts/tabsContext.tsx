import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  type FlowType,
  type FlowVersionItem,
  type TweaksType,
  OnlineState,
  type WorkFlow,
} from '@/features/space/build/flow/flow'
import {
  type TabsContextType,
  type TabsState,
} from '@/features/space/build/flow/tabs'
import useFlowStore from '@/features/space/build/flow/flowStore'

// Minimal adapter to keep flow/version state available to migrated flow pages.
const TabsContextInitialValue: TabsContextType = {
  flow: null,
  setFlow: () => {},
  saveFlow: async () => Promise.resolve(),
  downloadFlow: () => {},
  uploadFlow: () => {},
  getNodeId: () => '',
  tabsState: {},
  setTabsState: () => {},
  paste: () => {},
  lastCopiedSelection: { nodes: [], edges: [] },
  setLastCopiedSelection: () => {},
  setTweak: () => {},
  getTweak: [],
  version: null,
  setVersion: () => {},
}

export const TabsContext = createContext<TabsContextType>(
  TabsContextInitialValue
)

export const TabsProvider = ({ children }: { children: ReactNode }) => {
  const storeFlow = useFlowStore((state) => state.flow)
  const [flow, setFlowState] = useState<FlowType | null>(null)
  const [version, setVersion] = useState<FlowVersionItem | null>(null)
  const [tabsState, setTabsState] = useState<TabsState>({})
  const [lastCopiedSelection, setLastCopiedSelection] = useState<{
    nodes: any
    edges: any
  }>({ nodes: [], edges: [] })
  const [getTweak, setTweakState] = useState<TweaksType[]>([])

  const setFlow = useCallback((_action: string, nextFlow: FlowType) => {
    setFlowState(nextFlow)
  }, [])

  const saveFlow = useCallback(async (nextFlow: FlowType) => nextFlow, [])

  const downloadFlow = useCallback(() => {}, [])

  const uploadFlow = useCallback(() => {}, [])

  const getNodeId = useCallback((nodeType: string) => {
    return `${nodeType}-${Date.now()}`
  }, [])

  const paste = useCallback(() => {}, [])

  const setTweak = useCallback((tweak: TweaksType) => {
    setTweakState((prev) => [...prev, tweak])
  }, [])

  useEffect(() => {
    if (!storeFlow) {
      setFlowState(null)
      return
    }

    const nextFlow: FlowType = {
      id: storeFlow.id,
      name: storeFlow.name,
      description: storeFlow.description ?? '',
      data: {
        nodes: storeFlow.nodes,
        edges: storeFlow.edges,
        viewport: storeFlow.viewport,
      },
      status: (storeFlow as WorkFlow & { status?: number }).status ?? OnlineState.OffLine,
      write: true,
      guide_word: (storeFlow as WorkFlow & { guideWord?: string }).guideWord ?? '',
      logo: (storeFlow as WorkFlow & { logo?: string }).logo,
    }

    setFlowState(nextFlow)
  }, [storeFlow])

  const value = useMemo(
    () => ({
      flow,
      setFlow,
      saveFlow,
      downloadFlow,
      uploadFlow,
      getNodeId,
      tabsState,
      setTabsState,
      paste,
      lastCopiedSelection,
      setLastCopiedSelection,
      setTweak,
      getTweak,
      version,
      setVersion,
    }),
    [
      flow,
      setFlow,
      saveFlow,
      downloadFlow,
      uploadFlow,
      getNodeId,
      tabsState,
      setTabsState,
      paste,
      lastCopiedSelection,
      setLastCopiedSelection,
      setTweak,
      getTweak,
      version,
      setVersion,
    ]
  )

  return <TabsContext.Provider value={value}>{children}</TabsContext.Provider>
}
