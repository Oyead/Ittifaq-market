"use client";

import {useTranslations} from "next-intl";
import {useRouter} from "@/i18n/navigation";
import {useState, type FormEvent} from "react";

import {ArrowRight} from "@/components/icons";
import {MarketSelect} from "@/components/market-select";
import {saveQuickSellDraft} from "@/lib/quick-sell-draft";
import type {Category} from "@/lib/marketplace";

export function HomeQuickSellForm({categories}: {categories: Category[]}) {
  const router = useRouter();
  const t = useTranslations("Home");
  const tUi = useTranslations("Ui.Home");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveQuickSellDraft({
      title: title.trim().slice(0, 140),
      category,
      price: price.replace(/[^\d.]/g, "").slice(0, 12),
    });
    router.push("/sell");
  }

  return (
    <form className="mt-5 space-y-3" onSubmit={submit}>
      <label className="block">
        <span className="field-label">{t("whatSelling")}</span>
        <input
          className="input-market"
          name="title"
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t("whatSellingPlaceholder")}
          type="text"
          value={title}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="block">
          <span className="field-label">{t("category")}</span>
          <MarketSelect
            name="category"
            onValueChange={setCategory}
            options={[
              {label: tUi("chooseOne"), value: ""},
              ...categories.map((item) => ({
                label: item.name,
                value: item.slug,
              })),
            ]}
            placeholder={tUi("chooseOne")}
            value={category}
          />
        </div>
        <label className="block">
          <span className="field-label">{tUi("priceEgp")}</span>
          <input
            className="input-market"
            inputMode="numeric"
            name="price"
            onChange={(event) => setPrice(event.target.value)}
            placeholder={tUi("pricePlaceholder")}
            type="text"
            value={price}
          />
        </label>
      </div>
      <button className="btn-primary w-full" type="submit">
        {t("quickSell")}
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
