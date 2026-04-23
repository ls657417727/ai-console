import { Tabs, TabsContent, TabsList, TabsTrigger } from "@gce/ui";

import { useTranslation } from "react-i18next";
import KnowledgeFile from "./KnowledgeFile";
import KnowledgeQa from "./KnowledgeQa";


export default function index() {

  const { t } = useTranslation('knowledge');

  const defaultValue = (() => {
    const page = window.LibPage;
    return page ? page.type : 'file'
  })();

  return (
    <div className="w-full h-full relative flex flex-col min-h-0 overflow-hidden">
      <Tabs defaultValue={defaultValue} className="flex flex-col flex-1 min-h-0 overflow-auto">
        <TabsList className="bg-transparent flex justify-start">
          <TabsTrigger
            value="file"
            className="data-[state=active]:shadow-none"
          >
            {t('lib.fileData')}
          </TabsTrigger>
          <TabsTrigger
            value="qa"
            className="data-[state=active]:shadow-none"
          >
            {t('lib.qaData')}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="qa" className="flex-1 min-h-0 overflow-hidden">
          <KnowledgeQa />
        </TabsContent>
        <TabsContent value="file" className="flex-1 min-h-0 overflow-hidden">
          <KnowledgeFile />
        </TabsContent>
      </Tabs>
    </div>
  );
}
