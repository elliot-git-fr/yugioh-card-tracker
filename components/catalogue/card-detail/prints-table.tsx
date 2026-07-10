import { getLocale, getTranslations } from "next-intl/server";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format";
import type { Locale } from "@/i18n/locales";

type Print = {
  id: string;
  setName: string;
  setCode: string;
  setRarity: string;
  setPrice: string | null;
  tcgDate: Date | null;
};

export async function PrintsTable({ prints }: { prints: Print[] }) {
  const t = await getTranslations("cardDetail.prints");
  const locale = (await getLocale()) as Locale;
  const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("set")}</TableHead>
            <TableHead>{t("rarity")}</TableHead>
            <TableHead>{t("date")}</TableHead>
            <TableHead>{t("price")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {prints.map((print) => (
            <TableRow key={print.id}>
              <TableCell>
                <p className="text-sm">{print.setName}</p>
                <p className="text-xs text-muted-foreground">{print.setCode}</p>
              </TableCell>
              <TableCell>
                {print.setRarity ? <Badge variant="secondary">{print.setRarity}</Badge> : "—"}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {print.tcgDate ? dateFormatter.format(print.tcgDate) : "—"}
              </TableCell>
              <TableCell className="text-sm tabular-nums">
                {print.setPrice ? formatCurrency(Number(print.setPrice), locale) : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
