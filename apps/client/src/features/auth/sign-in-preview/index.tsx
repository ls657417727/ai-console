import { SignIn } from '../sign-in'
import { SignInInteractionProvider } from '../sign-in/sign-in-interaction-context'

export default function SignInPreview() {
  return (
    <SignInInteractionProvider value={{ disableLogin: true, lockFormInputs: true, isPreview: true }}>
      <SignIn />
    </SignInInteractionProvider>
  )
}
