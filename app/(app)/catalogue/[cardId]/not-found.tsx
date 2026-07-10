import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { FileQuestion } from "lucide-react";

export default async function CardNotFound() {
  const t = await getTranslations("cardDetail");

  return (
    <div className="mx-auto max-w-lg py-12">
      <EmptyState
        icon={FileQuestion}
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={
          <Button render={<Link href="/catalogue" />} variant="outline">
            {t("backToCatalogue")}
          </Button>
        }
      />
    </div>
  );
}
