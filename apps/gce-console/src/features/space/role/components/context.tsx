import { createContext, useContext, useState } from 'react';
/** systemSpaceRole内置，spaceRole*/
type pageType = 'systemSpaceRole' | 'spaceRole';
export type pageTypeContextType = {
  pageType: pageType;
  spaceId?: string;
  togglepageType: () => void;
};

export const pageTypeContext = createContext<pageTypeContextType>({
  // 空间id，内置空间角色不需要
  spaceId:undefined,
  pageType:'systemSpaceRole',
  togglepageType:() => {}
});

export function PageTypeProvider({ children, type = 'systemSpaceRole', spaceId }: { children: React.ReactNode, type: pageType, spaceId?:string }) {
  const [pageType, setpageType] = useState<pageType>(type);
  const togglepageType = () => {
    setpageType((prev) => (prev === 'systemSpaceRole' ? 'spaceRole' : 'systemSpaceRole'));
  };

  return (
    <pageTypeContext.Provider value={{ pageType, togglepageType,spaceId }}>
      {children}
    </pageTypeContext.Provider>
  );
}
