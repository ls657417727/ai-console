import { useToast } from "@/hooks/use-toast";
import { forwardRef, useMemo, useState, useImperativeHandle, } from "react";
import DrillingTree from "@/components/drilling-tree";
import DialogComp from "@/components/common/dialog";
import { roleOrgUserTreeGet, roleRelationUserGet, roleUpdateBindPost } from "@/servers";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import './member-dialog.scss'
import {
  Form,
  FormItem
} from '@gce/ui'
import { useForm } from 'react-hook-form';

const MemberDialog = forwardRef(({ onChange }: any, ref) => {

  // pageType渲染的页面类型
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const initForm = () => {
    return {
      id: "",
      name: "",
      userIds: []
    }
  };
  const formSchema = z.object({
    "id": z.string(),
    "name": z.string().optional(),
    "userIds": z.array(z.string()).optional(),
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  const [formId, userIds] = form.watch(['id', 'userIds'])
  const { message } = useToast();
  const onOrgCheckChange = (...rest: string[][]) => {
    form.setValue('userIds', rest[0]);
  }
  const getDetails = async (id: string) => {
    const { error, data } = await roleRelationUserGet({
      roleId: id
    })
    if (!error) {

      form.setValue('userIds', data?.content || [])
    }
  }
  useImperativeHandle(ref, () => ({
    open(item?: any) {
      setOpen(true);
      form.reset({ ...initForm(), ...item })
      getDetails(item.id)
    }
  }));

  const handleSubmit = async (data: FormValues) => {
    const roleId = formId || undefined
    const params = {
      id: roleId as string,
      userIds: data.userIds || []
    }
    const finishSuccessful = () => {
      message({
        variant: 'success',
        description: '保存成功'
      });
      setOpen(false);
      onChange?.();
    }
    setLoading(true)
    const { error } = await roleUpdateBindPost(params)
    if (!error) {
      finishSuccessful()
    }
    setLoading(false)
  };
  // 自定义树型请求
  const drillingTreeRequest = useMemo(() => {
    return {
      responsePath: 'data',
      params: {},
      httpFn(params: any) {
        return roleOrgUserTreeGet(params)
      }
    }
  }, [])

  const itemCellRender = (props: any) => {
    const { data, orgSvg, } = props || {}
    if (data.dataType === 1) {
      return (
        <div className="flex items-center gap-2 py-1">
          <img width='30px' height='30px' src={orgSvg}></img>
          <span className="text-text-regular flex-1 truncate" title={data.name}>
            {data.name}
          </span>
        </div>
      )
    }
    return userItemCellRender(props)
  }
  const orgItemCellRender = (props: any) => {
    const { data, orgSvg } = props || {}

    return <>
      <div className="flex items-center gap-2 py-1">
        <img width='30px' height='30px' src={orgSvg}></img>
        <span className="text-text-regular flex-1 truncate" title={data.name}>
          {data.name}
        </span>
      </div></>
  }
  const userItemCellRender = (props: any) => {
    const { data, path, userSvg } = props || {}
    // const orgName = path.join('/')

    const orgName = path?.[path?.length - 1] || ''
    let type = '1';
    // 根据需求渲染
    if (data.name && data.username && data.sourceUserId) {
      type = '1'
    } else if (data.name && data.sourceUserId) {
      type = '2'
    } else {
      type = '3'
    }
    const first = () => {
      return (
        <div className="flex justify-between overflow-hidden items-center">
          <div className="flex-1 truncate">
            <span className="mr-1" title={data.name}>{data.name}</span>
            <span className="text-xs" title={data.username}>({data.username})</span>
          </div>
          <div className="text-[10px]" title={data.sourceUserId}>
            {(data.sourceUserId || '').length > 13 ? (data.sourceUserId || '').slice(0, 13) + '...' : data.sourceUserId}
          </div>
        </div>
      )
    }
    const second = () => {
      return (
        <div className="flex justify-between overflow-hidden items-center">
          <div className="flex-1 truncate" title={data.name}>
            <span>{data.name}</span>
          </div>
          <div className="text-[10px]">
            {(data.sourceUserId || '').length > 13 ? (data.sourceUserId || '').slice(0, 13) + '...' : data.sourceUserId}
          </div>
        </div>
      )
    }
    const third = () => {
      return (
        <div className="flex justify-between overflow-hidden items-center">
          <div className="flex-1 truncate" title={data.username || data.name}>
            <span>{data.username || data.name}</span>
          </div>
        </div>
      )
    }
    return (
      <div className="flex overflow-hidden w-[calc(100%+65px)] flex-1 items-center gap-2 py-1 cursor-default">
        <img width='30px' height='30px' src={userSvg}></img>
        <div className="text-text-regular flex-1 overflow-hidden">
          <div className="mb-1 overflow-hidden">
            {type === '1' && first()}
            {type === '2' && second()}
            {type === '3' && third()}
          </div>
          <div className="text-[10px] truncate" title={orgName}>{orgName}</div>
        </div>

      </div>
    )
  }
  const [themeText] = useState({
    selectBox: {
      placeholder4: '输入组织或人员搜索',
    },
    selectUserBox: {
      placeholder2: '输入用户名、姓名或工号', // 人员
    }
  })
  return (
    <DialogComp loading={loading} className="max-h-[70vh] w-[850px]" title={`成员管理 - ${form.watch('name')}`} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>

      <Form {...form}>
        <FormItem>
          <DrillingTree
            className="role-member-dialog-custeom-drillingtree"
            checkStrictly={false}
            itemSize={50}
            height={250}
            fields={{
              value: 'id',
              label: 'name',
              showValue: 'sourceUserId',
              children: 'children',
              searchFields: ['username'],
              virtualOrg: (item) => item.physical === false ? '[虚] ' : ''
            }}
            cacheKey="cacheOrgAndUserTreeByCurSystem"
            treeRequest={drillingTreeRequest}
            isOrgFn={node => {
              return [1].includes(node?.dataType)
            }}
            selectedData={userIds}
            onChange={onOrgCheckChange}
            mode={4}
            itemCellRender={itemCellRender}
            orgItemCellRender={orgItemCellRender}
            userItemCellRender={userItemCellRender}
            themeText={themeText}
          />
        </FormItem>
      </Form>
    </DialogComp>
  );
});

export default MemberDialog;
