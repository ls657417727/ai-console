import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import trash from "@/assets/imgs/agentSquare/trash.svg";
import { cn } from "@/lib/utils";
import { SearchCardList } from "./components/search-card-list";
import { useAgentSearchPageContext } from "./components/agent-search-shell";
import { AgentTabBar } from "./shared";

export default function AgentSearchPage() {
  const { t } = useTranslation();
  const {
    activeSearchTab,
    commitKeyword,
    handleSearchTabChange,
    handleConfirmAction,
    historyLoading,
    historyRecords,
    loadMoreRef,
    loadingMore,
    longPressedRecordId,
    searchLoading,
    searchResults,
    searchTabs,
    setLongPressedRecordId,
    startLongPress,
    stopLongPress,
    trimmedKeyword,
    wasLongPressTriggered,
  } = useAgentSearchPageContext();

  return (
    <div className="px-4 pb-8 text-[#20242d] h-[calc(100vh-60px)] overflow-hidden">
      {trimmedKeyword ? (
        <section className="pt-2 flex flex-col gap-3 h-full">
          <div className="">
            <AgentTabBar
              activeTab={activeSearchTab}
              allowDeselect
              onDeselect={() => {
                handleSearchTabChange(null);
              }}
              onTabChange={handleSearchTabChange}
              tabs={searchTabs}
            />
          </div>
          <div className="flex-1 min-h-0 overflow-auto">
            <SearchCardList
              agents={searchResults}
              emptyText={t("agent.search.empty")}
              isLoading={searchLoading}
              loadMoreRef={loadMoreRef}
              loadingMore={loadingMore}
            />
          </div>

        </section>
      ) : (
        <section className="pt-1 h-full overflow-auto">
          {historyLoading ? (
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  "w-16",
                  "w-[88px]",
                  "w-20",
                  "w-[104px]",
                  "w-[72px]",
                  "w-24",
                ].map((widthClass, index) => (
                  <div
                    className={cn(
                      "h-8 animate-pulse rounded-[8px] bg-[#f3f5fa]",
                      widthClass
                    )}
                    key={index}
                  />
                ))}
              </div>
              <div className="mt-1 h-6 w-6 shrink-0 animate-pulse rounded-full bg-[#f3f5fa]" />
            </div>
          ) : (
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {historyRecords.map((record) => {
                  const isDeleteMode = longPressedRecordId === record.id;
                  return (
                    <div className="relative max-w-full" key={record.id}>
                      <button
                        className={cn(
                          "inline-flex max-w-full items-center rounded-[8px] border border-[#E1E3EF] bg-white px-3 py-2 text-xs leading-none text-[#20242d] select-none",
                          isDeleteMode &&
                          "border-[#f1b8b8] bg-[#fff5f5] pr-11 text-[#c24141]"
                        )}
                        onClick={() => {
                          if (wasLongPressTriggered()) {
                            return;
                          }

                          if (isDeleteMode) {
                            setLongPressedRecordId(null);
                            return;
                          }

                          commitKeyword(record.content);
                        }}
                        onPointerCancel={stopLongPress}
                        onPointerDown={() => {
                          startLongPress(record.id);
                        }}
                        onPointerLeave={stopLongPress}
                        onPointerUp={stopLongPress}
                        style={{
                          userSelect: "none",
                          WebkitTouchCallout: "none",
                          WebkitUserSelect: "none",
                        }}
                        type="button"
                      >
                        <span className="truncate">{record.content}</span>
                      </button>
                      {isDeleteMode ? (
                        <button
                          aria-label={t("agent.search.deleteTitle")}
                          className="absolute top-1/2 right-3 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-[#fde2e2] text-[#c24141] transition active:scale-95"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            $dialog.show({
                              title: t("agent.search.deleteTitle"),
                              content: t("agent.search.deleteDescription"),
                              onOK: async () => {
                                const success = await handleConfirmAction({
                                  type: "single",
                                  record,
                                });
                                return success;
                              },
                            });
                          }}
                          type="button"
                        >
                          <X className="h-3.5 w-3.5" strokeWidth={2.4} />
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {historyRecords.length > 0 ? (
                <button
                  aria-label={t("agent.search.clear")}
                  className="flex flex-shrink-0 items-center justify-center rounded-full text-[#20242d] transition active:scale-95"
                  onClick={() => {
                    $dialog.show({
                      title: t("agent.search.clearTitle"),
                      content: t("agent.search.clearDescription"),
                      onOK: async () => {
                        const success = await handleConfirmAction({
                          type: "clear",
                        });
                        return success;
                      },
                    });
                  }}
                  type="button"
                >
                  <img
                    alt={t("agent.search.clear")}
                    className="h-6 w-6"
                    src={trash}
                  />
                </button>
              ) : null}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
