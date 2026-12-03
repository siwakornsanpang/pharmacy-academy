"use client";

import { useState } from "react";
import { CouponForm, emptyCoupon } from "@/components/coupon-form";
import { Page, PageHeader } from "@/components/ui";

export default function NewCouponPage() {
  const [initial] = useState(emptyCoupon);
  return (
    <Page>
      <PageHeader title="สร้างคูปองใหม่" subtitle="กำหนดรายละเอียดและเงื่อนไขคูปองส่วนลด" crumbs={[{ label: "การเงิน" }, { label: "คูปองส่วนลด", href: "/backoffice/module/academy/payments/coupons" }, { label: "สร้างใหม่" }]} />
      <CouponForm initial={initial} isNew />
    </Page>
  );
}
