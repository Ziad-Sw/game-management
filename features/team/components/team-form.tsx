"use client";

import { useState } from "react";
import { DEFAULT_STAFF_PERMISSIONS, type User, type StaffPermissions } from "@/types/database";
import { useToast } from "@/components/ui/toast";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SectionCard } from "@/components/ui/section-card";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useMutation, errorMessageFrom } from "@/hooks/use-mutation";
import { formatCount } from "@/lib/format/number";
import { ENDPOINTS } from "@/lib/constants/endpoints";

interface TeamManagementFormProps {
  initialTeamMembers: User[];
  canEdit?: boolean;
}

const PERMISSION_OPTIONS = [
  { key: "manage_settings", label: "الإعدادات" },
  { key: "view_archive", label: "أرشيف الورديات" },
  { key: "manage_expenses", label: "المصاريف" },
] as const;

type EditablePermissionKey = (typeof PERMISSION_OPTIONS)[number]["key"];
type EditablePermissions = Record<EditablePermissionKey, boolean>;

export default function TeamManagementForm({
  initialTeamMembers,
  canEdit = true,
}: TeamManagementFormProps) {
  const { showToast } = useToast();
  const [teamMembers, setTeamMembers] = useState(initialTeamMembers);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteDisplayName, setInviteDisplayName] = useState("");
  const [addedMember, setAddedMember] = useState<{ loginId: string; displayName: string } | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editLoginId, setEditLoginId] = useState("");
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editPermissions, setEditPermissions] = useState<EditablePermissions | null>(null);
  const [editEmail, setEditEmail] = useState("");
  const [deleteConfirmUserId, setDeleteConfirmUserId] = useState<string | null>(
    null
  );

  const { mutate: inviteMember, isPending: isInviting } = useMutation();
  const { mutate: saveMember, isPending: isSavingEdit } = useMutation();
  const { mutate: deleteMember, isPending: isDeleting } = useMutation();

  const handleInvite = async () => {
    if (!inviteEmail.trim()) {
      showToast("error", "يرجى إدخال البريد الإلكتروني");
      return;
    }

    await inviteMember({
      context: "Error inviting user",
      successMessage: "تمت إضافة العضو بنجاح",
      fallbackError: "حدث خطأ أثناء إضافة العضو",
      getErrorMessage: errorMessageFrom,
      onSuccess: (data) => {
        setTeamMembers((prev) => [...prev, data.user]);
        setInviteEmail("");
        setInviteDisplayName("");
        setAddedMember({
          loginId: data.user.login_id,
          displayName: data.user.display_name || data.user.email || "",
        });
      },
      action: async (): Promise<{ user: User }> => {
        const response = await fetch(ENDPOINTS.team.invite, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: inviteEmail.trim(),
            display_name: inviteDisplayName.trim() || undefined,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "فشلت إضافة العضو");
        }

        return data;
      },
    });
  };

  const handleCopyLoginId = async () => {
    if (!addedMember) return;
    await navigator.clipboard.writeText(addedMember.loginId);
    showToast("success", "تم نسخ معرّف الدخول");
  };

  const startEditing = (member: User) => {
    setEditingUserId(member.id);
    setEditLoginId(member.login_id);
    setEditDisplayName(member.display_name);
    setEditEmail(member.email || "");
    setEditPermissions({
      manage_settings: member.permissions?.manage_settings === true,
      view_archive: member.permissions?.view_archive === true,
      manage_expenses: member.permissions?.manage_expenses === true,
    });
  };

  const cancelEditing = () => {
    setEditingUserId(null);
    setEditLoginId("");
    setEditDisplayName("");
    setEditEmail("");
    setEditPermissions(null);
  };

  const handleSaveEdit = async () => {
    if (!editingUserId || !editPermissions) return;

    if (!editLoginId.trim()) {
      showToast("error", "معرّف الدخول لا يمكن أن يكون فارغًا");
      return;
    }

    if (!editDisplayName.trim()) {
      showToast("error", "الاسم لا يمكن أن يكون فارغًا");
      return;
    }

    await saveMember({
      context: "Error saving edit",
      successMessage: "تم تحديث العضو بنجاح",
      fallbackError: "حدث خطأ أثناء تحديث العضو",
      getErrorMessage: errorMessageFrom,
      onSuccess: (data) => {
        setTeamMembers((prev) =>
          prev.map((m) => (m.id === editingUserId ? data.user : m))
        );
        cancelEditing();
      },
      action: async (): Promise<{ user: User }> => {
        const fullPermissions: StaffPermissions = {
          ...DEFAULT_STAFF_PERMISSIONS,
          manage_settings: editPermissions.manage_settings,
          manage_team: editPermissions.manage_settings,
          view_archive: editPermissions.view_archive,
          manage_expenses: editPermissions.manage_expenses,
        };
        const response = await fetch(ENDPOINTS.team.byId(editingUserId), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            login_id: editLoginId.trim(),
            display_name: editDisplayName.trim(),
            email: editEmail.trim() || undefined,
            permissions: fullPermissions,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "فشل تحديث العضو");
        }

        return data;
      },
    });
  };

  const handleDelete = async () => {
    if (!deleteConfirmUserId) return;

    await deleteMember({
      context: "Error deleting user",
      successMessage: "تم حذف العضو وفقد صلاحية الدخول",
      fallbackError: "حدث خطأ أثناء حذف العضو",
      getErrorMessage: errorMessageFrom,
      onSuccess: () => {
        setTeamMembers((prev) => prev.filter((m) => m.id !== deleteConfirmUserId));
        setDeleteConfirmUserId(null);
      },
      action: async () => {
        const response = await fetch(ENDPOINTS.team.byId(deleteConfirmUserId), {
          method: "DELETE",
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "فشل حذف العضو");
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Invite Section */}
      <SectionCard
        title="إضافة عضو جديد"
        description="أدخل اسم الموظف وبريده الإلكتروني. النظام سيولّد معرّف دخول تلقائيًا."
      >

        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          <Input
            type="text"
            value={inviteDisplayName}
            onChange={(e) => setInviteDisplayName(e.target.value)}
            disabled={!canEdit}
            className="sm:w-64"
            placeholder="اسم الموظف (اختياري)"
          />
          <Input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleInvite(); }}
            disabled={!canEdit}
            className="flex-1"
            placeholder="example@email.com"
            dir="ltr"
          />
          <button
            type="button"
            onClick={handleInvite}
            disabled={!canEdit || isInviting}
            className="min-h-[44px] min-w-[100px] rounded-lg bg-primary px-4 py-2 text-sm font-medium text-surface-page transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isInviting ? "جاري..." : "تأكيد"}
          </button>
        </div>
      </SectionCard>

      {/* Active Members Section */}
      <div className="rounded-xl bg-surface-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          الأعضاء النشطون ({formatCount(teamMembers.length)})
        </h2>

        {teamMembers.length === 0 ? (
          <p className="text-sm text-foreground-muted">لا يوجد أعضاء نشطون. قم بإضافة أول عضو.</p>
        ) : (
          <div className="space-y-4">
            {teamMembers.map((member) => (
              <div key={member.id}>
                {editingUserId === member.id ? (
                  /* Edit Mode */
                  <div className="rounded-lg bg-surface-page/50 p-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        معرّف الدخول
                      </label>
                      <Input
                        type="text"
                        value={editLoginId}
                        onChange={(e) => setEditLoginId(e.target.value)}
                        disabled={!canEdit}
                        dir="ltr"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        الاسم
                      </label>
                      <Input
                        type="text"
                        value={editDisplayName}
                        onChange={(e) => setEditDisplayName(e.target.value)}
                        disabled={!canEdit}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">
                        البريد الإلكتروني
                      </label>
                      <Input
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        disabled={!canEdit}
                        dir="ltr"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        الصلاحيات
                      </label>
                      <div className="space-y-2">
                        {PERMISSION_OPTIONS.map(({ key, label }) => (
                          <label
                            key={key}
                            className="flex items-center gap-3 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={editPermissions?.[key] ?? false}
                              onChange={(e) => {
                                if (!editPermissions) return;
                                setEditPermissions({
                                  ...editPermissions,
                                  [key]: e.target.checked,
                                });
                              }}
                              disabled={!canEdit}
                              className="h-5 w-5 rounded border-foreground-muted/30 bg-surface-page text-primary focus:ring-primary/30 disabled:opacity-50"
                            />
                            <span className="text-sm text-foreground">
                              {label}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        disabled={!canEdit || isSavingEdit}
                        className="flex-1 min-h-[44px] rounded-lg bg-primary px-4 py-2 text-sm font-medium text-surface-page hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSavingEdit ? "جاري الحفظ..." : "حفظ التغييرات"}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        disabled={!canEdit}
                        className="flex-1 min-h-[44px] rounded-lg border border-foreground-muted/30 px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-page disabled:opacity-50"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  /* View Mode */
                  <div className="flex items-center justify-between rounded-lg bg-surface-page/50 p-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground truncate">
                          {member.display_name}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          member.role === "owner"
                            ? "bg-yellow-500/10 text-yellow-400"
                            : "bg-blue-500/10 text-blue-400"
                        }`}>
                          {member.role === "owner" ? "مدير" : "موظف"}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-foreground-muted" dir="ltr">
                        {member.email || ""}
                      </div>
                    </div>
                    {member.role !== "owner" && (
                      <div className="flex items-center gap-2 mr-4">
                        <button
                          type="button"
                          onClick={() => startEditing(member)}
                          disabled={!canEdit}
                          className="min-h-[44px] rounded-lg px-4 py-2 text-sm text-primary hover:bg-primary/10 transition-colors disabled:opacity-30"
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmUserId(member.id)}
                          disabled={!canEdit}
                          className="min-h-[44px] rounded-lg px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-30"
                        >
                          حذف
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmUserId && (
        <ConfirmDialog
          title="تأكيد حذف العضو"
          message="هل أنت متأكد من حذف هذا العضو؟ العضو سيفقد صلاحية الدخول فورًا."
          confirmLabel={isDeleting ? "جاري الحذف..." : "حذف"}
          onConfirm={handleDelete}
          onCancel={() => setDeleteConfirmUserId(null)}
          confirmDisabled={isDeleting}
          cancelDisabled={isDeleting}
        />
      )}

      {/* Added Member ID Popup */}
      {addedMember && (
        <Modal className="w-full max-w-sm rounded-xl border border-foreground-muted/20 bg-surface-card p-6 shadow-2xl text-center">
          <h2 className="text-lg font-semibold text-foreground">
            تمت إضافة الموظف
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            {addedMember.displayName}
          </p>
          <div className="mt-4 rounded-lg bg-surface-page p-4">
            <p className="text-xs text-foreground-muted">معرّف الدخول</p>
            <div
              dir="ltr"
              className="mt-1 text-2xl font-bold tracking-widest text-foreground break-all"
            >
              {addedMember.loginId}
            </div>
          </div>
          <p className="mt-3 text-xs text-foreground-muted">
            شارك هذا المعرّف مع الموظف — هو ما يدخل به إلى النظام.
          </p>
          <div className="mt-4 flex gap-2">
            <Button
              variant="secondary"
              size="md"
              fill
              onClick={handleCopyLoginId}
            >
              نسخ المعرّف
            </Button>
            <Button
              variant="primary"
              size="md"
              fill
              onClick={() => setAddedMember(null)}
            >
              تم
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
