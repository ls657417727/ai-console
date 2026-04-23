import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useAuth } from "@/context/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function UnauthorizedPage() {
  const navigate = useNavigate();
  const { defaultEntryPath } = useAuth();
  const { t } = useTranslation();
  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
      return;
    }

    navigate(defaultEntryPath, { replace: true });
  };

  return (
    <div className="mx-auto flex min-h-svh w-full flex-col bg-background text-foreground">
      <main className="flex flex-1 items-center px-4 py-8">
        <Card className="w-full text-center">
          <CardHeader className="space-y-3">
            <p className="text-5xl font-semibold leading-none text-foreground">
              401
            </p>
            <CardTitle className="text-xl font-semibold">
              {t("unauthorized.title")}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {t("unauthorized.description")}
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
            >
              {t("unauthorized.back")}
            </Button>
            <Button
              type="button"
              onClick={() => navigate(defaultEntryPath, { replace: true })}
            >
              {t("unauthorized.home")}
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
