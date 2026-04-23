import { createContext, useState } from 'react';

type pageType = 'system' | 'user';
export type pageTypeContextType = {
  pageType: pageType;
  togglepageType: () => void;
};

export const pageTypeContext = createContext<pageTypeContextType>({
  pageType: 'system',
  togglepageType: () => { }
});

export function PageTypeProvider({ children, type = 'system' }: { children: React.ReactNode, type: pageType }) {
  const [pageType, setpageType] = useState<pageType>(type);

  const togglepageType = () => {
    setpageType((prev) => (prev === 'system' ? 'user' : 'system'));
  };

  return (
    <pageTypeContext.Provider value={{ pageType, togglepageType }}>
      {children}
    </pageTypeContext.Provider>
  );
}
