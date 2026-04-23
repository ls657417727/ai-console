import { createContext, type ReactNode } from "react";
import appConfig from "@/config/app";

type LocationContextValue = {
  appConfig: typeof appConfig;
};

export const locationContext = createContext<LocationContextValue>({
  appConfig,
});

export const LocationProvider = ({ children }: { children: ReactNode }) => {
  return (
    <locationContext.Provider value={{ appConfig }}>
      {children}
    </locationContext.Provider>
  );
};
