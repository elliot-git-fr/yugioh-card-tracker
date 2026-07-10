import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { FileQuestion } from "lucide-react";

export default async function SetProgressNotFound() {
  const t = await getTranslations("collectionProgress.setDetail");

  return (
    <div className="mx-auto max-w-lg py-12">
      <EmptyState
        icon={FileQuestion}
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={
          <Button render={<Link href="/collection-progress" />} variant="outline">
            {t("backToList")}
          </Button>
        }
      />
    </div>
  );
}
