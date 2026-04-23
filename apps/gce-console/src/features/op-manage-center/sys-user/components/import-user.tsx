import { forwardRef, useContext } from "react";
import { useTranslation } from "react-i18next";
import CommonImportUserDialog, {
  type ImportDialogSubmitSuccessHandler,
  type ImportUserDialogRef,
} from "@/components/common/import-user-dialog";
import {
  sysUserImportSystemUserLogPageGet,
  sysUserImportSystemUserByImportTypePost,
  sysUserImportSystemUserByImportTypePostBody,
  sysUserSystemUserTemplateGet,
} from "@/servers";
import { pageTypeContext, type pageTypeContextType } from "./context";
import z from "zod";

const ImportUser = forwardRef<ImportUserDialogRef, { onChange?: () => void }>(
  ({ onChange }, ref) => {
    const { t } = useTranslation();
    const { pageType } = useContext<pageTypeContextType>(pageTypeContext);
    const isBuildInSystemUser = pageType === 'system'
    const onSubmitSuccess: ImportDialogSubmitSuccessHandler = ({
      data,
      message,
    }) => {
      const errorList = data?.content || [];
      if (errorList.length > 0) {
        message({
          type: "error",
          description: errorList.map(
            (item: any) => `${item?.columnName}: ${item?.errorMsg}`
          ),
        });
        return false;
      }
      return true;
    };

    return (
      <CommonImportUserDialog
        ref={ref}
        onChange={onChange}
        title={t("page.system.innerUser.importUser")}
        baseSchema={sysUserImportSystemUserByImportTypePostBody}
        submitApi={async (formData) => {
          return await sysUserImportSystemUserByImportTypePost(formData.importType, formData)
        }}
        downloadTemplateApi={sysUserSystemUserTemplateGet}
        downloadFileName={"导入用户模板.xlsx"}
        onSubmitSuccess={onSubmitSuccess}
        pageQueryApi={sysUserImportSystemUserLogPageGet}
        tableApiParams={
          {
            importType: isBuildInSystemUser ? 1 : 2
          }
        }
      />
    );
  }
);

ImportUser.displayName = "ImportUser";

export default ImportUser;
