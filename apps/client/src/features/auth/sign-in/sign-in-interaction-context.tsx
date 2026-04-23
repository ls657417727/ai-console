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

const SignInInteractionContext = createContext<SignInInteractionContextValue>(defaultValue)

type SignInInteractionProviderProps = {
  children: React.ReactNode
  value: SignInInteractionContextValue
}

export function SignInInteractionProvider({ children, value }: SignInInteractionProviderProps) {
  return (
    <SignInInteractionContext.Provider value={value}>
      {children}
    </SignInInteractionContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSignInInteraction() {
  return useContext(SignInInteractionContext)
}
