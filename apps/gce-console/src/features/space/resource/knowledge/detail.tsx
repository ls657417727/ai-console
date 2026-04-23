import { Tabs, TabsContent } from "@gce/ui";
import BreadcrumbComp from "@/components/breadcrumb";
import { useEffect, useState } from "react";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import Files from "./components/Files";
import Paragraphs from "./components/Paragraphs";
import { ViewLayout } from "@/components/layout/view-layout";

export default function FilesPage() {
  const { t } = useTranslation('space')
  const [value, setValue] = useState('file')
  const [fileId, setFileId] = useState('')
  const { id } = useParams({ from: '/_authenticated/space/resource/knowledge/$id' })
  const [breadcrumbName, setBreadcrumbName] = useState(t('knowledgeDetail'))

  useEffect(() => {
    if (typeof window === 'undefined') return
    // @ts-ignore
    const [libname] = window.libname || []
    if (libname) {
      localStorage.setItem('libname', libname)
    }
    const name = libname || localStorage.getItem('libname') || ''
    if (name) setBreadcrumbName(name)
  }, [])

  const onPreview = (id: string | number) => {
    setFileId(String(id))
    setValue('chunk')
  }
  const handleBackFromChunk = () => {
    if (value === 'chunk') {
      setValue('file');
      setFileId('');
    }
  };
  const breadcrumbList = [
    { name: t('resourceLibrary'), to: '/space/resource?type=knowledge' },
    { name: breadcrumbName, to: `/space/resource/knowledge/${id}` },
  ]

  return (
    <ViewLayout
      header={
        <BreadcrumbComp list={breadcrumbList} className="mb-4" backUrl="/space/resource?type=knowledge" />
      }
    >
      {/* tab */}
      <Tabs value={value} onValueChange={(v) => {
        setValue(v);
        setFileId('');
      }} className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <TabsContent value="file" className="mt-0 flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <Files onPreview={onPreview} />
          </div>
        </TabsContent>
        <TabsContent value="chunk" className="mt-0 flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <Paragraphs fileId={fileId} onBack={handleBackFromChunk} />
          </div>
        </TabsContent>
      </Tabs>
    </ViewLayout>
  )
};
