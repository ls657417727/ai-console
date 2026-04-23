
import { useConfirm } from "@/hooks/use-confirm";
import { useToast, } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";

import { TableLayout } from '@/components/table/table-layout'
import { Tabs, TabsList, TabsTrigger } from "@gce/ui";
import { useState } from "react";
import ApiAccessLog from "./components/api-access";
import ApiErrorLog from "./components/api-error";
// type: system user
export default function APILog() {
  const { t } = useTranslation();
  const { confirm } = useConfirm()
  const navigate = useNavigate()
  const { toast, message } = useToast();
  const [tabActive, setTabActive] = useState('1')
  const memberTypes = [
    { value: '1', label: t('page.system.log.apiAccess.title') },
    { value: '2', label: t('page.system.log.apiError.title') },
  ]
  const handleTabChange = (value: string) => {
    setTabActive(value);
  }
  return <TableLayout
    title={<Tabs value={tabActive} onValueChange={handleTabChange}>
      <TabsList>
        {memberTypes.map((item) => (
          <TabsTrigger
            key={item.value}
            value={item.value}
          >
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>}
    description=""
  >
    {tabActive === '1' &&  <ApiAccessLog></ApiAccessLog>

    }
    {
      tabActive === '2' && <ApiErrorLog></ApiErrorLog>
    }
  </TableLayout>
}
