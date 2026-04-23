import { FormLabel } from "@gce/ui";

export default function RequiredLabel({ children }: { children: React.ReactNode }) {
  return (
    <FormLabel>
      <span className="text-error mr-1">*</span>
      {children}
    </FormLabel>
  )
}
