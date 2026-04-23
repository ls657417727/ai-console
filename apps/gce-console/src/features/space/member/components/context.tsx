import type { SpacePageResponseDetail } from '@/servers';
import { createContext, useContext, useState } from 'react';
/** systemSpaceRole内置，spaceRole*/
export type pageTypeContextType = {
  spaceId: number;
  spaceDetails?: SpacePageResponseDetail;
};

export const pageTypeContext = createContext<pageTypeContextType>({
  // 空间id，内置空间角色不需要
  spaceId:0,
  spaceDetails:undefined,
});

export function PageTypeProvider({ children, spaceId,spaceDetails }: { children: React.ReactNode } & pageTypeContextType) {
  return (
    <pageTypeContext.Provider value={{ spaceId,spaceDetails }}>
      {children}
    </pageTypeContext.Provider>
  )
}
