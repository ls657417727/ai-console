import User from '../components'
import { PageTypeProvider } from '../components/context'
export default function InnerUser() {
  return <PageTypeProvider type='system'>
    <User></User>
  </PageTypeProvider>
}
