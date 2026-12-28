import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import AuthenticatedShell from "@/components/shared/authenticated-shell";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  SESSION_COOKIE_NAME,
  verifySessionCookieValue,
} from "@/lib/auth/session";
import BilliardSettingsForm from "@/features/billiard/components/billiard-settings-form";
import { getUserPermissions } from "@/lib/auth/permissions";
import type { PricingRule } from "@/types";

async function getCurrentUser() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionCookie) {
    return null;
  }

  const session = await verifySessionCookieValue(sessionCookie);
  if (!session) {
    return null;
  }

  const supabase = createAdminClient();
  const { data: user, error } = await supabase
    .from("users")
    .select("id, login_id, display_name, role, shop_id, permissions")
    .eq("id", session.user_id)
    .limit(1)
    .maybeSingle();

  if (error || !user) {
    return null;
  }

  return user;
}

async function getShopData(shopId: string) {
  const supabase = createAdminClient();
  const { data: shop, error } = await supabase
    .from("shops")
    .select("id, name, billiard_enabled, billiard_table_count")
    .eq("id", shopId)
    .limit(1)
    .maybeSingle();

  if (error || !shop) {
    return null;
  }

  return shop;
}

async function getShopName(shopId: string) {
  const supabase = createAdminClient();
  const { data: shop, error } = await supabase
    .from("shops")
    .select("name")
    .eq("id", shopId)
    .limit(1)
    .maybeSingle();

  if (error || !shop) {
    return "المحل";
  }

  return shop.name;
}

async function getOwnerName(shopId: string) {
  const supabase = createAdminClient();
  const { data: shop, error } = await supabase
    .from("shops")
    .select("owner_name")
    .eq("id", shopId)
    .limit(1)
    .maybeSingle();

  if (error || !shop) {
    return null;
  }

  return shop.owner_name;
}

async function getPricingRules(shopId: string) {
  const supabase = createAdminClient();
  const { data: rules, error } = await supabase
    .from("pricing_rules")
    .select("id, station_type, mode, unit, rate, play_type, play_subtype")
    .eq("shop_id", shopId)
    .eq("station_type", "billiard");

  if (error) {
    return [];
  }

  return (rules as PricingRule[]) || [];
}

export default async function BilliardSettingsPage() {
  const user = await getCurrentUser();
  if (!user) {
    return <div>Error loading settings</div>;
  }

  const userPerms = await getUserPermissions(user.id);
  const canEdit = userPerms?.role === "owner" || userPerms?.permissions?.manage_settings === true;
  if (!canEdit) {
    redirect("/?denied=1");
  }

  const shopData = await getShopData(user.shop_id);
  const shopName = await getShopName(user.shop_id);
  const ownerName = await getOwnerName(user.shop_id);
  const pricingRules = await getPricingRules(user.shop_id);

  if (!shopData) {
    return <div>Error loading settings</div>;
  }

  return (
    <AuthenticatedShell user={user} shopName={shopName} ownerName={ownerName}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-foreground">إعدادات البلياردو</h1>
          <p className="mt-2 text-foreground-muted">إدارة طاولات البلياردو وتسعيرها</p>
        </div>

        <BilliardSettingsForm
          initialBilliardEnabled={shopData.billiard_enabled}
          initialPricingRules={pricingRules}
          initialTableCount={shopData.billiard_table_count || 0}
          canEdit={canEdit}
        />
      </div>
    </AuthenticatedShell>
  );
}
