"use client";

import { Building2, CheckCircle2, Clock, Lock, PlusCircle, Printer, Search, Unlock, X } from "lucide-react";
import type { PortalInvoice, PortalPlan, SchoolLead } from "../../lib/portalApi";

export function SchoolModals({
  noCreditsModal,
  setNoCreditsModal,
  onGoToPlans,
  selectedLead,
  setSelectedLead,
  handleUnlockLead,
  handleLeadAction,
  checkoutPlan,
  setCheckoutPlan,
  couponCode,
  setCouponCode,
  couponDiscount,
  handleApplyCoupon,
  paymentMode,
  setPaymentMode,
  paymentNote,
  setPaymentNote,
  subscribing,
  handleSubscribePlan,
  activeInvoice,
  setActiveInvoice,
  showBranchModal,
  setShowBranchModal,
  branchSearchQuery,
  setBranchSearchQuery,
  handleSearchBranch,
  branchSearching,
  branchSearchResults,
  setBranchSearchResults,
  selectedBranchToClaim,
  setSelectedBranchToClaim,
  branchProofText,
  setBranchProofText,
  branchSubmitting,
  handleClaimBranchSubmit,
  showAccountSwitcher,
  setShowAccountSwitcher,
  managedSchools,
  pendingBranchClaims,
  activeSchoolId,
  handleSwitchBranch,
}: {
  noCreditsModal: boolean;
  setNoCreditsModal: (v: boolean) => void;
  onGoToPlans: () => void;
  selectedLead: SchoolLead | null;
  setSelectedLead: (v: SchoolLead | null) => void;
  handleUnlockLead: (lead: SchoolLead) => void;
  handleLeadAction: (leadId: number, action: string, reason?: string, schoolNote?: string, followupDate?: string) => void;
  checkoutPlan: PortalPlan | null;
  setCheckoutPlan: (v: PortalPlan | null) => void;
  couponCode: string;
  setCouponCode: (v: string) => void;
  couponDiscount: number;
  handleApplyCoupon: () => void;
  paymentMode: string;
  setPaymentMode: (v: string) => void;
  paymentNote: string;
  setPaymentNote: (v: string) => void;
  subscribing: boolean;
  handleSubscribePlan: (e: React.FormEvent) => void;
  activeInvoice: PortalInvoice | null;
  setActiveInvoice: (v: PortalInvoice | null) => void;
  showBranchModal: boolean;
  setShowBranchModal: (v: boolean) => void;
  branchSearchQuery: string;
  setBranchSearchQuery: (v: string) => void;
  handleSearchBranch: () => void;
  branchSearching: boolean;
  branchSearchResults: any[];
  setBranchSearchResults: (v: any[]) => void;
  selectedBranchToClaim: any | null;
  setSelectedBranchToClaim: (v: any | null) => void;
  branchProofText: string;
  setBranchProofText: (v: string) => void;
  branchSubmitting: boolean;
  handleClaimBranchSubmit: (e: React.FormEvent) => void;
  showAccountSwitcher: boolean;
  setShowAccountSwitcher: (v: boolean) => void;
  managedSchools: any[];
  pendingBranchClaims: any[];
  activeSchoolId?: number;
  handleSwitchBranch: (id: number) => void;
}) {
  return (
    <>
      {/* 1. NO CREDITS MODAL */}
      {noCreditsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-w-md rounded-3xl bg-surface-container-lowest p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-error-container text-on-error-container">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-serif text-2xl font-semibold text-primary">
              Not Enough Lead Credits — Please Upgrade
            </h3>
            <p className="mt-2 text-sm text-on-surface-variant">
              You currently have <strong>0 lead credits</strong> remaining. Subscribe to a{" "}
              <strong>1-Year Membership Plan (100 Leads)</strong> or add a{" "}
              <strong>Lead Booster Pack (+50 / +100 Leads)</strong> to unlock parent mobile numbers and emails.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setNoCreditsModal(false);
                  onGoToPlans();
                }}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-secondary-container px-4 text-xs font-bold text-white"
              >
                Lead Booster Pack (+50 / +100)
              </button>
              <button
                type="button"
                onClick={() => {
                  setNoCreditsModal(false);
                  onGoToPlans();
                }}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-primary px-4 text-xs font-bold text-white"
              >
                View 1-Year Paid Plans
              </button>
            </div>
            <button
              type="button"
              onClick={() => setNoCreditsModal(false)}
              className="mt-4 text-xs font-semibold text-outline underline"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* 2. LEAD DETAILS SLIDE-OVER DRAWER */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-surface-container-lowest h-full overflow-y-auto p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-outline-variant/40 pb-4">
                <h3 className="font-serif text-xl font-semibold text-primary">Admission Lead Details</h3>
                <button
                  type="button"
                  onClick={() => setSelectedLead(null)}
                  className="rounded-lg p-1.5 text-outline hover:bg-surface-container"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <p>
                  <strong>Parent Name:</strong> {selectedLead.parentName} ({selectedLead.relation})
                </p>
                <p>
                  <strong>Student Name:</strong> {selectedLead.childName}
                </p>
                <p>
                  <strong>Admission For Class:</strong> {selectedLead.className} ({selectedLead.session})
                </p>
                <p>
                  <strong>Location:</strong> {selectedLead.city} (Preferred: {selectedLead.preferredLocation})
                </p>
                {selectedLead.note && (
                  <div className="rounded-xl bg-surface-container-low p-3 text-xs text-on-surface-variant">
                    <strong>Parent Note:</strong> &ldquo;{selectedLead.note}&rdquo;
                  </div>
                )}

                <div className="rounded-2xl bg-surface-container p-4">
                  <p className="font-bold text-primary">Parent Contact Information</p>
                  <p className="mt-1">
                    <strong>Mobile:</strong> {selectedLead.mobile}
                  </p>
                  <p>
                    <strong>Email:</strong> {selectedLead.email}
                  </p>
                  {!selectedLead.isUnlocked && (
                    <button
                      type="button"
                      onClick={() => handleUnlockLead(selectedLead)}
                      className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-white"
                    >
                      <Unlock className="h-4 w-4" />
                      <span>Unlock Full Number &amp; Email (Uses 1 Credit)</span>
                    </button>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    handleLeadAction(
                      selectedLead.id,
                      "",
                      "",
                      String(fd.get("schoolNote") || ""),
                      String(fd.get("followupDate") || "")
                    );
                    setSelectedLead(null);
                  }}
                  className="space-y-3 pt-2"
                >
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                      Follow-up Note
                    </label>
                    <input
                      name="schoolNote"
                      defaultValue={selectedLead.schoolNote}
                      placeholder="e.g. Spoke with parent, campus visit scheduled on Saturday"
                      className="h-10 w-full rounded-xl border border-outline-variant px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                      Follow-up Date
                    </label>
                    <input
                      type="date"
                      name="followupDate"
                      defaultValue={selectedLead.followupDate}
                      className="h-10 w-full rounded-xl border border-outline-variant px-3 text-xs"
                    />
                  </div>
                  <button type="submit" className="h-10 w-full rounded-xl bg-emerald-600 text-xs font-bold text-white">
                    Save Lead Notes
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. PLAN / TOP-UP CHECKOUT MODAL */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-surface-container-lowest p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-outline-variant/40 pb-3">
              <h3 className="font-serif text-xl font-semibold text-primary">Request Plan (Super Admin Approval)</h3>
              <button type="button" onClick={() => setCheckoutPlan(null)} className="text-xs font-bold text-outline">
                Close
              </button>
            </div>
            <form onSubmit={handleSubscribePlan} className="mt-4 space-y-4">
              <div className="rounded-2xl bg-surface-container-low p-4">
                <p className="text-base font-extrabold text-primary">{checkoutPlan.name}</p>
                <p className="text-xs text-on-surface-variant">
                  +{checkoutPlan.leadsIncluded} Verified Lead Credits &middot; {checkoutPlan.validityDays} Days Validity
                </p>
                <div className="mt-3 space-y-1 border-t border-outline-variant/40 pt-2 text-xs">
                  <div className="flex justify-between">
                    <span>Base Price:</span>
                    <span>Rs. {checkoutPlan.price.toLocaleString("en-IN")}</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between font-bold text-emerald-700">
                      <span>Coupon Discount:</span>
                      <span>- Rs. {couponDiscount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>GST ({checkoutPlan.gstPercent}%):</span>
                    <span>
                      Rs.{" "}
                      {Math.round(
                        (Math.max(0, checkoutPlan.price - couponDiscount) * checkoutPlan.gstPercent) / 100
                      ).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-outline-variant/40 pt-1.5 text-sm font-extrabold text-primary">
                    <span>Total Payable:</span>
                    <span>
                      Rs.{" "}
                      {(
                        Math.max(0, checkoutPlan.price - couponDiscount) +
                        Math.round(
                          (Math.max(0, checkoutPlan.price - couponDiscount) * checkoutPlan.gstPercent) / 100
                        )
                      ).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Have a Coupon Code? (e.g. PRO20)"
                  className="h-10 flex-1 rounded-xl border border-outline-variant px-3 text-xs uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="h-10 rounded-xl border border-primary px-4 text-xs font-bold text-primary"
                >
                  Apply
                </button>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                  Select Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-sm"
                >
                  <option value="upi">UPI / QR Transfer</option>
                  <option value="card">Credit / Debit Card</option>
                  <option value="bank">Bank Transfer (NEFT / RTGS / IMPS)</option>
                  <option value="online">Online Payment Gateway</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                  Transaction Reference / Note (Optional)
                </label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="e.g. UTR / Transaction ID"
                  className="h-11 w-full rounded-xl border border-outline-variant px-3 text-sm"
                />
              </div>

              {/* PES_PLAN_APPROVAL_V12_MODAL */}
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                After submission, your request goes to <strong>Super Admin</strong>. Lead credits &amp; featured status activate only after Admin approval.
              </div>
              <button
                type="submit"
                disabled={subscribing}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r from-primary to-primary-container px-6 text-sm font-bold text-white shadow-md"
              >
                {subscribing ? "Submitting Request..." : `Submit Plan Request (+${checkoutPlan.leadsIncluded} Leads after Approval)`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 4. PRINTABLE GST INVOICE */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl bg-surface-container-lowest p-8 shadow-2xl">
            <div className="flex items-start justify-between border-b-2 border-primary pb-4">
              <div>
                <h3 className="font-serif text-2xl font-bold text-primary">ProEduServ</h3>
                <p className="text-xs text-on-surface-variant">GST Tax Invoice &middot; Education &amp; Admission Portal</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold text-primary">{activeInvoice.invoiceNumber}</p>
                <p className="text-xs text-on-surface-variant">Issued: {activeInvoice.issuedDate}</p>
                <span className="mt-1 inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-bold uppercase text-emerald-800">
                  {activeInvoice.status}
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-between text-xs">
              <div>
                <p className="font-bold uppercase text-on-surface-variant">Billed To Institution</p>
                <p className="mt-1 text-sm font-extrabold text-primary">{activeInvoice.recipientName}</p>
                <p className="text-on-surface-variant">{activeInvoice.recipientAddress}</p>
              </div>
              <div className="text-right">
                <p className="font-bold uppercase text-on-surface-variant">Payment Mode</p>
                <p className="mt-1 font-bold text-primary">{activeInvoice.paymentMode}</p>
              </div>
            </div>

            <table className="mt-6 w-full border-collapse text-sm">
              <thead>
                <tr className="bg-surface-container text-left text-xs uppercase text-on-surface-variant">
                  <th className="p-3">Membership / Lead Pack Description</th>
                  <th className="p-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-outline-variant/40">
                  <td className="p-3 font-semibold">{activeInvoice.planDescription}</td>
                  <td className="p-3 text-right font-bold">Rs. {activeInvoice.subtotal.toLocaleString("en-IN")}</td>
                </tr>
              </tbody>
            </table>

            <div className="mt-4 ml-auto w-64 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>Rs. {activeInvoice.subtotal.toLocaleString("en-IN")}</span>
              </div>
              {activeInvoice.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount:</span>
                  <span>- Rs. {activeInvoice.discount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>GST ({activeInvoice.gstPercent}%):</span>
                <span>Rs. {activeInvoice.gstAmount.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between border-t-2 border-primary pt-2 text-base font-extrabold text-primary">
                <span>Total Paid:</span>
                <span>Rs. {activeInvoice.totalAmount.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-bold text-white"
              >
                <Printer className="h-4 w-4" />
                <span>Print / Save as PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="h-10 rounded-xl border border-outline-variant px-5 text-xs font-bold text-on-surface-variant"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. LINK ANOTHER BRANCH MODAL */}
      {showBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl bg-surface-container-lowest p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between border-b border-outline-variant/40 pb-4">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-primary flex items-center gap-2">
                  <Building2 className="h-6 w-6 text-secondary-container" />
                  <span>Link Another Branch / School</span>
                </h3>
                <p className="mt-1 text-xs text-on-surface-variant">
                  Search for another branch or school you manage and submit a claim request for admin approval.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowBranchModal(false);
                  setSelectedBranchToClaim(null);
                  setBranchSearchQuery("");
                  setBranchSearchResults([]);
                  setBranchProofText("");
                }}
                className="rounded-full p-2 text-outline hover:bg-surface-container"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleClaimBranchSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-on-surface-variant">
                  Step 1: Search School / Branch Name or City
                </label>
                <div className="mt-2 flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-outline" />
                    <input
                      type="text"
                      value={branchSearchQuery}
                      onChange={(e) => setBranchSearchQuery(e.target.value)}
                      placeholder="Type school name or city..."
                      className="h-11 w-full rounded-xl border border-outline-variant pl-10 pr-4 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSearchBranch}
                    disabled={branchSearching}
                    className="h-11 rounded-xl bg-primary px-5 text-xs font-bold text-white"
                  >
                    {branchSearching ? "Searching..." : "Search"}
                  </button>
                </div>

                {branchSearchResults.length > 0 && !selectedBranchToClaim && (
                  <div className="mt-3 max-h-48 overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-low p-2 space-y-1.5">
                    {branchSearchResults.map((item: any) => (
                      <div
                        key={item.schoolId}
                        onClick={() => setSelectedBranchToClaim(item)}
                        className="flex cursor-pointer items-center justify-between rounded-lg bg-surface-container-lowest p-3 hover:bg-surface-container"
                      >
                        <div>
                          <p className="text-sm font-bold text-primary">{item.name}</p>
                          <p className="text-xs text-on-surface-variant">
                            {item.city}, {item.state} &middot; {item.board}
                          </p>
                        </div>
                        <span className="rounded-lg bg-primary-fixed px-3 py-1 text-xs font-bold text-primary">
                          Select
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedBranchToClaim && (
                <div className="rounded-2xl border border-primary/40 bg-surface-container-low p-4 flex justify-between items-start">
                  <div>
                    <p className="text-sm font-extrabold text-primary">{selectedBranchToClaim.name}</p>
                    <p className="text-xs text-on-surface-variant">
                      {selectedBranchToClaim.city}, {selectedBranchToClaim.state} &middot; {selectedBranchToClaim.board}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBranchToClaim(null)}
                    className="text-xs font-bold text-error underline"
                  >
                    Change
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase text-on-surface-variant">
                  Step 2: Proof of Ownership / Authority Note
                </label>
                <textarea
                  rows={3}
                  value={branchProofText}
                  onChange={(e) => setBranchProofText(e.target.value)}
                  placeholder="Provide registration number, affiliation code, or authorization note..."
                  className="mt-2 w-full rounded-xl border border-outline-variant p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBranchModal(false)}
                  className="h-10 rounded-xl border border-outline-variant px-5 text-xs font-bold text-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedBranchToClaim || branchSubmitting}
                  className="h-10 rounded-xl bg-primary px-6 text-xs font-bold text-white disabled:opacity-50"
                >
                  {branchSubmitting ? "Submitting..." : "Submit Branch Link Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. SCHOOL / BRANCH SWITCHER MODAL */}
      {showAccountSwitcher && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAccountSwitcher(false);
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-surface-container-lowest shadow-2xl">
            <div className="flex items-center justify-between border-b border-outline-variant/40 px-6 py-4">
              <div>
                <h3 className="font-serif text-xl font-semibold text-primary">Your Schools &amp; Branches</h3>
                <p className="text-xs text-on-surface-variant">Switch dashboard to manage another school profile</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAccountSwitcher(false)}
                className="rounded-full p-2 text-outline hover:bg-surface-container"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2.5">
              {managedSchools.map((item: any) => {
                const isActive = item.id === activeSchoolId;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSwitchBranch(item.id)}
                    className={`flex cursor-pointer items-center justify-between rounded-2xl p-3.5 border transition ${
                      isActive
                        ? "border-primary bg-surface-container"
                        : "border-outline-variant/50 hover:bg-surface-container-low"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-extrabold text-primary text-sm">{item.name}</p>
                        <p className="text-xs text-on-surface-variant">
                          {item.city} &middot; {item.board || "CBSE"}
                        </p>
                      </div>
                    </div>
                    {isActive ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Active</span>
                      </span>
                    ) : (
                      <span className="rounded-xl border border-primary px-3 py-1 text-xs font-bold text-primary">
                        Switch &rarr;
                      </span>
                    )}
                  </div>
                );
              })}

              {pendingBranchClaims.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="px-2 text-[11px] font-bold uppercase text-outline">Pending Admin Verification</p>
                  {pendingBranchClaims.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-3"
                    >
                      <div>
                        <p className="text-xs font-extrabold text-primary">{item.name}</p>
                        <p className="text-[11px] text-on-surface-variant">{item.city}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        <Clock className="h-3 w-3" />
                        Pending
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-outline-variant/40 bg-surface-container-low p-4">
              <button
                type="button"
                onClick={() => {
                  setShowAccountSwitcher(false);
                  setShowBranchModal(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/50 bg-surface-container-lowest py-3 text-xs font-bold text-primary hover:bg-surface-container transition"
              >
                <PlusCircle className="h-4 w-4 text-secondary-container" />
                <span>+ Link / Add Another School or Branch</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
