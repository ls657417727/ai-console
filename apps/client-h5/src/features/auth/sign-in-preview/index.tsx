import { SignIn } from '@/features/auth/sign-in'
import { SignInInteractionProvider } from '@/features/auth/sign-in/sign-in-interaction-context'

export default function SignInPreview() {
  return (
    <SignInInteractionProvider
      value={{ disableLogin: true, isPreview: true, lockFormInputs: true }}
    >
      <SignIn onAuthenticate={async () => false} onCasLogin={() => {}} />
    </SignInInteractionProvider>
  )
}
