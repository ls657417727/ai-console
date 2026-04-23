import { createContext, useContext } from 'react'

type SignInInteractionContextValue = {
  disableLogin: boolean
  lockFormInputs: boolean
  isPreview: boolean
}

const defaultValue: SignInInteractionContextValue = {
  disableLogin: false,
  lockFormInputs: false,
  isPreview: false,
}

const SignInInteractionContext =
  createContext<SignInInteractionContextValue>(defaultValue)

type SignInInteractionProviderProps = {
  children: React.ReactNode
  value: SignInInteractionContextValue
}

export function SignInInteractionProvider({
  children,
  value,
}: SignInInteractionProviderProps) {
  return (
    <SignInInteractionContext.Provider value={value}>
      {children}
    </SignInInteractionContext.Provider>
  )
}

export function useSignInInteraction() {
  return useContext(SignInInteractionContext)
}
