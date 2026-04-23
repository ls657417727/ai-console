import type { KnowledgeCategoryCreate } from "@/servers";

export type KnowledgeCategoryTreeNode = {
  id: number;
  name: string;
  children?: KnowledgeCategoryTreeNode[];
};

export type CreateKnowledgeCategoryDialogProps = {
  open: boolean;
  treeData: KnowledgeCategoryTreeNode[];
  onOpenChange: (open: boolean) => void;
  onSuccess: () => Promise<void> | void;
};

export type CreateKnowledgeCategoryFormState = Pick<
  KnowledgeCategoryCreate,
  "name" | "remark"
> & {
  parentId: string;
};
