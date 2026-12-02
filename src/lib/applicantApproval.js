/**
 * Approve an applicant record in Supabase and store the approver's name (`approved_by`).
 * Falls back cleanly if the `approved_by` column has not yet been migrated in Supabase.
 *
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {string} applicantId
 * @param {{ approvedBy: string, notes?: string, cardNumber?: string }} payload
 * @returns {Promise<{ missingApprovedByColumn: boolean }>}
 */
export async function approveApplicant(
  client,
  applicantId,
  { approvedBy, notes, cardNumber } = {},
) {
  const baseUpdate = { status: "approved" };
  if (notes !== undefined) baseUpdate.notes = notes;
  if (cardNumber) baseUpdate.card_number = cardNumber;

  const fullUpdate = approvedBy
    ? { ...baseUpdate, approved_by: approvedBy }
    : baseUpdate;

  const { error } = await client
    .from("applicants")
    .update(fullUpdate)
    .eq("id", applicantId);

  if (!error) {
    return { missingApprovedByColumn: false };
  }

  const msg = (error.message || "").toLowerCase();
  const missingApprovedByColumn =
    Boolean(approvedBy) &&
    (error.code === "PGRST204" ||
      error.code === "42703" ||
      msg.includes("approved_by"));

  if (!missingApprovedByColumn) {
    throw error;
  }

  const { error: fallbackError } = await client
    .from("applicants")
    .update(baseUpdate)
    .eq("id", applicantId);

  if (fallbackError) {
    throw fallbackError;
  }

  return { missingApprovedByColumn: true };
}
