import { createContext, useContext, useEffect, type ReactNode } from "react";

type SetMobileHeaderRightSlot = (slot: ReactNode | null) => void;

const MobileHeaderRightSlotContext =
  createContext<SetMobileHeaderRightSlot | null>(null);

export function MobileHeaderRightSlotProvider({
  children,
  setRightSlot,
}: {
  children: ReactNode;
  setRightSlot: SetMobileHeaderRightSlot;
}) {
  return (
    <MobileHeaderRightSlotContext.Provider value={setRightSlot}>
      {children}
    </MobileHeaderRightSlotContext.Provider>
  );
}

export function useMobileHeaderRightSlot(slot: ReactNode | null) {
  const setRightSlot = useContext(MobileHeaderRightSlotContext);

  useEffect(() => {
    if (!setRightSlot) {
      return;
    }

    setRightSlot(slot);

    return () => {
      setRightSlot(null);
    };
  }, [setRightSlot, slot]);
}
