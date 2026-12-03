"use client";

import { useParams } from "next/navigation";
import { CouponForm } from "@/components/coupon-form";
import { Page, PageHeader } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function EditCouponPage() {
  const { id } = useParams<{ id: string }>();
  const [coupons] = useStore("coupons");
  const c = coupons.find((x) => x.id === id);
  const crumbs = [{ label: "การเงิน" }, { label: "คูปองส่วนลด", href: "/backoffice/module/academy/payments/coupons" }];
  if (!c) return <Page><PageHeader title="ไม่พบคูปอง" crumbs={crumbs} /></Page>;
  return (
    <Page>
      <PageHeader title={`แก้ไขคูปอง ${c.code}`} crumbs={[...crumbs, { label: c.code }]} />
      <CouponForm key={c.id} initial={c} isNew={false} />
    </Page>
  );
}
