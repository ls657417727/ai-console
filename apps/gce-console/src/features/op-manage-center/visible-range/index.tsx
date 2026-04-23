
import { useRef, useState, useContext, useEffect, useMemo, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import DrillingTree from "@/components/drilling-tree";
import { Button } from "@gce/ui";
import { useToast } from "@/hooks/use-toast";
import { applicationAuthUserListGet, applicationUpdateAuthUserPost, orgOrgUserTreeGet, type ApplicationAuthUserUpdateReqDTO, type UserDataDTO } from "@/servers";
import { TableLayout } from "@/components/table/table-layout";
export default function VisibleRange() {
  const { t } = useTranslation();
  const [, setInitLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [form, setForm] = useState<{ ids: string[] }>({
    ids: [],
  })
  const { message, toast } = useToast()
  const [treeMap, setTreeMapList] = useState<Map<string, any>>()
  const cacheKey = 'cacheOrgAndUserTree'
  const getRangeDetails = async () => {
    setInitLoading(true);
    try {
      const { error, data } = await applicationAuthUserListGet()
      if (!error) {
        setForm((prev) => {
          return {
            ...prev,
            ids: (data?.content || []).map((item) => item.dataId)
          }
        })
      }
    } finally {
      setInitLoading(false);
    }
  }
  const handleSubmitClick = async () => {
    if (form.ids?.length === 0) return message({
      // title: t('common.tip'),
      description: t('components.formComponent.isRequired'),
      variant: 'warning'
    })
    const params: ApplicationAuthUserUpdateReqDTO = {
      dataList: getALlCheckedKeys(form.ids)
    }
    setSaveLoading(true)
    try {
      const { error } = await applicationUpdateAuthUserPost(params)
      if (!error) {
        message({
          // title: t('common.tip'),
          description: t('common.saveSuccess'),
          variant: 'success'
        })
      }
    } finally {
      setSaveLoading(false);
    }
  }
  const drillingTreeRequest = useMemo(() => {
    return {
      responsePath: 'data',
      params: {},
      httpFn(params: any) {
        // return getUserOrgTreeApiV1OrgUserOrgTreeGet(params)
        return orgOrgUserTreeGet(params)
      }
    }
  }, [])

  // const getTreeList = () => {
  //     if (cacheKey && globalCacheData[cacheKey]) {
  //         const data = deepClone(globalCacheData[cacheKey]);
  //         return data;
  //     }
  // }
  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prevForm) => ({
      ...prevForm,
      [name]: value
    }));
  };
  const getALlCheckedKeys = (keys: any): UserDataDTO[] => {
    const selectRangeData = keys.map((key: string) => {
      const node = treeMap?.get(key) || { id: '', dataType: 1 };
      return {
        dataId: key,
        dataType: node?.data?.dataType
      }
    })
    return selectRangeData
  }

  const onTreeChange = (checkedKeys: any, node: any) => {
    // console.log('checkedKeys',checkedKeys)
    checkedKeys && handleInputChange({ target: { name: 'ids', value: checkedKeys } } as ChangeEvent<HTMLInputElement>)

  }

  const onHalfChange = (halfKeys: any) => {
    // halfKeys && setALlCheckedKeys(halfKeys)
  }
  const onTreeMapChange = (val: any) => {
    setTreeMapList(val)
  }
  useEffect(() => {
    getRangeDetails()
  }, [])
  return <TableLayout loading={saveLoading} title={t('page.opManageCenter.visibleRange.title')}>
    <div className="flex-1 overflow-auto">
      <DrillingTree
        cacheKey={cacheKey}
        virtualOrg={false}
        selectedData={form.ids || []}
        itemSize={50}
        treeRequest={drillingTreeRequest}
        isOrgFn={node => {
          return [1].includes(node?.dataType)
        }}
        refreshClearKeys={false}
        height={400}
        checkStrictly={true}
        mode={2}
        fields={{
          value: 'id',
          showValue: 'sourceUserId',
          children: 'children',
          label: 'name',
          virtualOrg: (item) => item.physical === false ? t('components.drillingTree.xu') : ''
        }}
        onChange={onTreeChange}
        onHalfChange={onHalfChange}
        // disabledFn={(data) => data.select === false} //不可选
        onTreeMapChange={onTreeMapChange}
      ></DrillingTree>

    </div>
    <div className="text-center mt-4">
      <Button className="px-11" onClick={handleSubmitClick}>{t('common.save')}</Button>
    </div>
  </TableLayout>
}
