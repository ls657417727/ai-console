// @ts-nocheck
import DrillingTreeV2 from '@/components/drilling-tree'
import DataSource from '@/components/drilling-tree/data.json'
export default function index() {
  return <DrillingTreeV2
    cacheKey='cacheKey'
    virtualOrg={false}
    itemSize={50}
    dataSource={[DataSource]}
    isOrgFn={node => {
      return [1, 2, 3].includes(node?.nodeType)
    }}
    checkStrictly={false}
    mode={1}
    fields={{
      value: 'id',
      showValue: 'sourceId',
      children: 'children',
      label: 'name',
      virtualOrg: (item) => item.physical === false ? '[虚] ' : ''
    }}></DrillingTreeV2>

}
