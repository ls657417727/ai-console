import { forwardRef, useContext } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import CommonImportUserDialog, {
  type ImportUserDialogRef,
} from "@/components/common/import-user-dialog";
import {
  spaceMemberImportMemberLogPagePost,
  /* spaceSpaceImportMemberLogPagePost, */
  spaceMemberImportMemberPost,
  spaceMemberImportMemberTemplateDownloadGet,
} from "@/servers";
import { pageTypeContext, type pageTypeContextType } from "../context";

const spaceImportUserSchema = z.object({
  space_id: z.string().optional(),
});

const ImportUserDialog = forwardRef<ImportUserDialogRef, { onChange?: () => void }>(
  ({ onChange }, ref) => {
    const { t } = useTranslation();
    const { spaceId, spaceDetails } =
      useContext<pageTypeContextType>(pageTypeContext);

    return (
      <CommonImportUserDialog
        ref={ref}
        onChange={onChange}
        title={t("page.system.innerUser.importUser")}
        baseSchema={spaceImportUserSchema}
        defaultValues={{
          space_id: spaceId,
        }}
        submitApi={(formData) =>
          spaceMemberImportMemberPost(
            {
              ...formData,
            },
            { space_id: String(spaceId) }
          )
        }
        downloadTemplateApi={spaceMemberImportMemberTemplateDownloadGet}
        downloadFileName={() =>
          `导入空间-[${spaceDetails?.name || ""}]-用户模板.xlsx`
        }
        pageQueryApi={spaceMemberImportMemberLogPagePost}
        tableApiParams={
          {
            spaceId
          }
        }
      />
    );
  }
);

ImportUserDialog.displayName = "ImportUserDialog";

export default ImportUserDialog;
