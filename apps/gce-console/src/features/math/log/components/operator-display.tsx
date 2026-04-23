import UserInfoTable from '@/components/common/user-info-table'

interface OperatorDisplayProps {
  username?: string
  name?: string
  workNo?: string
}

export function OperatorDisplay({
  username,
  name,
  workNo,
}: OperatorDisplayProps) {
  return <UserInfoTable username={username} name={name} sourceUserId={workNo} />
}
