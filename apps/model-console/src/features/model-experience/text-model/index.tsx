import { useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useModelExperienceChat } from '../hooks/use-model-experience-chat'
import {
  ModelExperienceChatScene,
  ModelExperienceFrame,
  ModelExperienceParameterTrigger,
} from '../shared'

const TextModelPage = () => {
  const { t } = useTranslation()
  const { activeSpace } = useAuth()
  const { modelId } = useSearch({
    from: '/_authenticated/model-experience/text-model/',
  })
  const {
    prompt,
    setPrompt,
    createConversation,
    historyItems,
    composerActions,
    messages,
    hasMoreMessages,
    loadingMoreMessages,
    loadMoreMessages,
    params,
    setParams,
    sendMessage,
    stopStream,
    isStreaming,
    isModelLoading,
    sessionSwitching,
    modelSwitching,
    paramUpdating,
    currentModelName,
    currentModelId,
    availableModels,
    switchModel,
    renameSession,
    deleteSession,
    attachmentFiles,
    attachmentUploadStatuses,
    attachmentPanelOpen,
    openAttachmentPanel,
    closeAttachmentPanel,
    addAttachmentFiles,
    removeAttachmentFile,
    commitParams,
    submitDisabled,
  } = useModelExperienceChat({
    scene: 'text',
    spaceId: activeSpace?.id,
    routeModelId: modelId,
  })

  return (
    <ModelExperienceFrame>
      <ModelExperienceChatScene
        title={t('page.modelExperience.titles.textModel')}
        prompt={prompt}
        onPromptChange={setPrompt}
        onSend={() => void sendMessage()}
        onCreateConversation={createConversation}
        historyItems={historyItems}
        composerActions={composerActions}
        messages={messages}
        hasMoreMessages={hasMoreMessages}
        loadingMoreMessages={loadingMoreMessages}
        onLoadMoreMessages={() => void loadMoreMessages()}
        modelId={currentModelId}
        modelName={currentModelName}
        modelOptions={availableModels}
        modelLoading={isModelLoading}
        onModelChange={(model) => void switchModel(model)}
        onRenameSession={renameSession}
        onDeleteSession={deleteSession}
        attachmentFiles={attachmentFiles}
        attachmentUploadStatuses={attachmentUploadStatuses}
        attachmentPanelOpen={attachmentPanelOpen}
        onOpenAttachmentPanel={openAttachmentPanel}
        onCloseAttachmentPanel={closeAttachmentPanel}
        onAddAttachmentFiles={addAttachmentFiles}
        onRemoveAttachmentFile={removeAttachmentFile}
        headerTrailing={
          <ModelExperienceParameterTrigger
            value={params}
            onChange={setParams}
            onOpenChange={(open) => {
              if (!open) {
                void commitParams()
              }
            }}
          />
        }
        submitDisabled={submitDisabled}
        isStreaming={isStreaming}
        sessionSwitching={sessionSwitching}
        modelSwitching={modelSwitching}
        paramUpdating={paramUpdating}
        onStop={() => void stopStream()}
      />
    </ModelExperienceFrame>
  )
}

export default TextModelPage
