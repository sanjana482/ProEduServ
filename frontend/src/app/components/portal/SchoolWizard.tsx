"use client";

import { ArrowRight, CheckCircle2, Clock, Plus, Trash2, Upload } from "lucide-react";

export const ALL_FACILITIES = [
  "Transport",
  "Sports",
  "Science labs",
  "Library",
  "Computer lab",
  "Hostel",
  "Swimming pool",
  "Smart classes",
  "Music & Arts",
  "Cafeteria",
  "Medical room",
  "CCTV",
  "Playground",
  "Auditorium",
];

export const GRADE_OPTIONS = [
  "Toddler",
  "Nursery",
  "LKG",
  "UKG",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
  "Class 11",
  "Class 12",
];

const WIZARD_STEP_LABELS = [
  "1. Basic",
  "2. Contact",
  "3. Academics",
  "4. Facilities",
  "5. Fees",
  "6. Awards",
  "7. Videos",
  "8. Photos",
  "9. Logo & Brochure",
  "10. Review & Submit",
];

export default function SchoolWizard({
  wizardStep,
  setWizardStep,
  form,
  setForm,
  account,
  savingProfile,
  uploadingField,
  handleSaveWizardStep,
  handleFileUpload,
  handleGalleryUpload,
}: {
  wizardStep: number;
  setWizardStep: (fn: number | ((prev: number) => number)) => void;
  form: any;
  setForm: (fn: any) => void;
  account: any;
  savingProfile: boolean;
  uploadingField: string | null;
  handleSaveWizardStep: (nextStep?: number) => void;
  handleFileUpload: (file: File, field: "image" | "logoUrl" | "brochureUrl") => void;
  handleGalleryUpload: (file: File, index: number) => void;
}) {
  return (
    <div className="rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
      <div className="border-b border-outline-variant/40 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold text-primary">
              Step {wizardStep} of 10 &middot; Staged Profile Editor
            </span>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-primary">
              Complete &amp; Update Your School Profile
            </h2>
          </div>
          {account?.editApprovalStatus === "pending" && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800">
              <Clock className="h-4 w-4 text-amber-600" />
              <span>Edits Submitted — Waiting for Admin Approval</span>
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-on-surface-variant">
          All changes you save here are sent to the ProEduServ Administrator for review and automatically published to
          the public website once approved.
        </p>

        {/* Step Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {WIZARD_STEP_LABELS.map((label, idx) => {
            const sNum = idx + 1;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setWizardStep(sNum)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  wizardStep === sNum
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-primary"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {/* Step 1: Basic Details */}
        {wizardStep === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">School Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Board</label>
              <select
                value={form.board}
                onChange={(e) => setForm({ ...form, board: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-sm"
              >
                {["CBSE", "ICSE", "IB", "Cambridge", "State Board", "NIOS", "No Board"].map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">School Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-sm"
              >
                <option value="Day">Day School</option>
                <option value="Boarding School">Boarding School</option>
                <option value="Play School">Play School</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Grades From</label>
              <select
                value={form.gradeFrom}
                onChange={(e) => setForm({ ...form, gradeFrom: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-sm"
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Grades To</label>
              <select
                value={form.gradeTo}
                onChange={(e) => setForm({ ...form, gradeTo: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-sm"
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-sm"
              >
                <option value="Co-ed">Co-ed</option>
                <option value="Boys">Boys Only</option>
                <option value="Girls">Girls Only</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Area / Locality
              </label>
              <input
                type="text"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Pincode</label>
              <input
                type="text"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Full Street Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {/* Step 2: Contact & Social */}
        {wizardStep === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Contact Person Name
              </label>
              <input
                type="text"
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Designation</label>
              <input
                type="text"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Mobile Number (10 digits)
              </label>
              <input
                type="text"
                maxLength={10}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Landline (with STD code, digits only)
              </label>
              <input
                type="text"
                maxLength={13}
                value={form.landline}
                onChange={(e) => setForm({ ...form, landline: e.target.value.replace(/\D/g, "") })}
                placeholder="01126543210"
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Official Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Official Website URL
              </label>
              <input
                type="url"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://www.yourschool.edu.in"
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                YouTube Channel / Video URL
              </label>
              <input
                type="url"
                value={form.youtubeUrl}
                onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Facebook Page URL
              </label>
              <input
                type="url"
                value={form.facebookUrl}
                onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Instagram URL</label>
              <input
                type="url"
                value={form.instagramUrl}
                onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">LinkedIn URL</label>
              <input
                type="url"
                value={form.linkedinUrl}
                onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {/* Step 3: Academics & About */}
        {wizardStep === 3 && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Medium of Instruction
              </label>
              <input
                type="text"
                value={form.medium}
                onChange={(e) => setForm({ ...form, medium: e.target.value })}
                placeholder="English"
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Student : Teacher Ratio
              </label>
              <input
                type="text"
                value={form.studentTeacherRatio}
                onChange={(e) => setForm({ ...form, studentTeacherRatio: e.target.value })}
                placeholder="18:1"
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">School Timing</label>
              <input
                type="text"
                value={form.schoolTiming}
                onChange={(e) => setForm({ ...form, schoolTiming: e.target.value })}
                placeholder="8:00 AM - 2:30 PM"
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Affiliation Number
              </label>
              <input
                type="text"
                value={form.affiliationNo}
                onChange={(e) => setForm({ ...form, affiliationNo: e.target.value })}
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Campus Size</label>
              <input
                type="text"
                value={form.campus}
                onChange={(e) => setForm({ ...form, campus: e.target.value })}
                placeholder="e.g. 12 Acres"
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Established Year
              </label>
              <input
                type="number"
                value={form.established}
                onChange={(e) => setForm({ ...form, established: e.target.value })}
                placeholder="1998"
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Total Students</label>
              <input
                type="number"
                value={form.students}
                onChange={(e) => setForm({ ...form, students: e.target.value })}
                placeholder="1500"
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">Total Teachers</label>
              <input
                type="number"
                value={form.teachers}
                onChange={(e) => setForm({ ...form, teachers: e.target.value })}
                placeholder="85"
                className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                About the School *
              </label>
              <textarea
                rows={5}
                value={form.about}
                onChange={(e) => setForm({ ...form, about: e.target.value })}
                placeholder="Describe your school's vision, academic excellence, boarding/day facilities, and achievements..."
                className="w-full rounded-xl border border-outline-variant p-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {/* Step 4: Facilities */}
        {wizardStep === 4 && (
          <div>
            <p className="mb-3 text-sm font-semibold text-on-surface-variant">
              Select all facilities available on your campus (grouped automatically on your public profile):
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {ALL_FACILITIES.map((fac) => {
                const checked = (form.facilities || []).includes(fac);
                return (
                  <label
                    key={fac}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold transition ${
                      checked
                        ? "border-primary bg-surface-container text-primary"
                        : "border-outline-variant/60 hover:bg-surface-container-low"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const list = form.facilities || [];
                        setForm({
                          ...form,
                          facilities: checked ? list.filter((x: string) => x !== fac) : [...list, fac],
                        });
                      }}
                      className="h-4 w-4 accent-primary"
                    />
                    <span>{fac}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 5: Fees */}
        {wizardStep === 5 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                  Minimum Yearly Fee (INR)
                </label>
                <input
                  type="number"
                  value={form.feeMin}
                  onChange={(e) => setForm({ ...form, feeMin: e.target.value })}
                  placeholder="65000"
                  className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                  Maximum Yearly Fee (INR)
                </label>
                <input
                  type="number"
                  value={form.feeMax}
                  onChange={(e) => setForm({ ...form, feeMax: e.target.value })}
                  placeholder="145000"
                  className="h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase text-on-surface-variant">
                  Class-wise Fee Breakdown Rows
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      feeComponents: [
                        ...(form.feeComponents || []),
                        { session: "2027-28", className: "Class 1", name: "Tuition Fee", frequency: "Annually", amount: 50000 },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-primary-fixed px-3 py-1 text-xs font-bold text-primary"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Fee Row</span>
                </button>
              </div>
              <div className="space-y-2.5">
                {(form.feeComponents || []).map((fc: any, i: number) => (
                  <div key={i} className="grid gap-2 rounded-xl border border-outline-variant/60 p-3 sm:grid-cols-5">
                    <input
                      type="text"
                      value={fc.className}
                      onChange={(e) => {
                        const next = [...form.feeComponents];
                        next[i] = { ...fc, className: e.target.value };
                        setForm({ ...form, feeComponents: next });
                      }}
                      placeholder="Class (e.g. Class 1)"
                      className="h-10 rounded-lg border border-outline-variant px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      value={fc.name}
                      onChange={(e) => {
                        const next = [...form.feeComponents];
                        next[i] = { ...fc, name: e.target.value };
                        setForm({ ...form, feeComponents: next });
                      }}
                      placeholder="Fee Head (e.g. Tuition Fee)"
                      className="h-10 rounded-lg border border-outline-variant px-2.5 text-xs sm:col-span-2"
                    />
                    <select
                      value={fc.frequency}
                      onChange={(e) => {
                        const next = [...form.feeComponents];
                        next[i] = { ...fc, frequency: e.target.value };
                        setForm({ ...form, feeComponents: next });
                      }}
                      className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-xs"
                    >
                      <option value="Annually">Annually</option>
                      <option value="Monthly">Monthly</option>
                      <option value="One-time">One-time</option>
                    </select>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        value={fc.amount}
                        onChange={(e) => {
                          const next = [...form.feeComponents];
                          next[i] = { ...fc, amount: e.target.value };
                          setForm({ ...form, feeComponents: next });
                        }}
                        placeholder="Amount"
                        className="h-10 w-full rounded-lg border border-outline-variant px-2.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            feeComponents: form.feeComponents.filter((_: any, idx: number) => idx !== i),
                          })
                        }
                        className="inline-flex h-10 items-center justify-center rounded-lg bg-error-container px-2.5 text-xs font-bold text-on-error-container"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 6: Awards */}
        {wizardStep === 6 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-on-surface-variant">
                Awards &amp; Recognitions (Name, Position/Rank, Year):
              </p>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    awards: [...(form.awards || []), { name: "", position: "1st Rank", year: "2025" }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-primary-fixed px-3 py-1.5 text-xs font-bold text-primary"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Award Row</span>
              </button>
            </div>
            {(form.awards || []).map((aw: any, i: number) => (
              <div key={i} className="grid gap-2.5 rounded-xl border border-outline-variant/60 p-3 sm:grid-cols-4">
                <input
                  type="text"
                  value={aw.name}
                  onChange={(e) => {
                    const next = [...form.awards];
                    next[i] = { ...aw, name: e.target.value };
                    setForm({ ...form, awards: next });
                  }}
                  placeholder="Award Name"
                  className="h-10 rounded-lg border border-outline-variant px-3 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={aw.position}
                  onChange={(e) => {
                    const next = [...form.awards];
                    next[i] = { ...aw, position: e.target.value };
                    setForm({ ...form, awards: next });
                  }}
                  placeholder="Position / Rank"
                  className="h-10 rounded-lg border border-outline-variant px-3 text-xs"
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={aw.year}
                    onChange={(e) => {
                      const next = [...form.awards];
                      next[i] = { ...aw, year: e.target.value };
                      setForm({ ...form, awards: next });
                    }}
                    placeholder="Year (2025)"
                    className="h-10 w-full rounded-lg border border-outline-variant px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, awards: form.awards.filter((_: any, idx: number) => idx !== i) })
                    }
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-error-container px-2.5 text-xs font-bold text-on-error-container"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Step 7: Videos */}
        {wizardStep === 7 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-on-surface-variant">Campus YouTube Video Links:</p>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    videos: [...(form.videos || []), { title: "Campus Tour", youtubeUrl: "" }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-primary-fixed px-3 py-1.5 text-xs font-bold text-primary"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add YouTube Link</span>
              </button>
            </div>
            {(form.videos || []).map((vd: any, i: number) => (
              <div key={i} className="grid gap-2.5 rounded-xl border border-outline-variant/60 p-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={vd.title}
                  onChange={(e) => {
                    const next = [...form.videos];
                    next[i] = { ...vd, title: e.target.value };
                    setForm({ ...form, videos: next });
                  }}
                  placeholder="Video Title"
                  className="h-10 rounded-lg border border-outline-variant px-3 text-xs"
                />
                <div className="flex gap-1.5 sm:col-span-2">
                  <input
                    type="url"
                    value={vd.youtubeUrl}
                    onChange={(e) => {
                      const next = [...form.videos];
                      next[i] = { ...vd, youtubeUrl: e.target.value };
                      setForm({ ...form, videos: next });
                    }}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="h-10 w-full rounded-lg border border-outline-variant px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, videos: form.videos.filter((_: any, idx: number) => idx !== i) })
                    }
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-error-container px-2.5 text-xs font-bold text-on-error-container"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Step 8: Photos */}
        {wizardStep === 8 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Primary Campus Cover Photo (1024 x 600 recommended)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="Paste cover image URL or Choose File ->"
                  className="h-11 flex-1 rounded-xl border border-outline-variant px-3.5 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-primary bg-surface-container-low px-4 text-xs font-extrabold text-primary hover:bg-surface-container transition whitespace-nowrap">
                  <Upload className="h-4 w-4" />
                  <span>{uploadingField === "image" ? "Uploading..." : "Choose File"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingField === "image"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, "image");
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase text-on-surface-variant">Campus Gallery Photos</p>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    photos: [...(form.photos || []), { url: "", caption: "" }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-primary-fixed px-3 py-1.5 text-xs font-bold text-primary"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Photo Row</span>
              </button>
            </div>

            {(form.photos || []).map((ph: any, i: number) => (
              <div key={i} className="grid gap-2.5 rounded-xl border border-outline-variant/60 p-3 sm:grid-cols-12 items-center">
                <div className="sm:col-span-6 flex gap-2">
                  <input
                    type="url"
                    value={ph.url}
                    onChange={(e) => {
                      const next = [...form.photos];
                      next[i] = { ...ph, url: e.target.value };
                      setForm({ ...form, photos: next });
                    }}
                    placeholder="Image URL or Choose File"
                    className="h-10 flex-1 rounded-lg border border-outline-variant px-3 text-xs"
                  />
                  <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-primary bg-surface-container-low px-2.5 text-xs font-bold text-primary">
                    <Upload className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleGalleryUpload(f, i);
                      }}
                    />
                  </label>
                </div>
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    value={ph.caption}
                    onChange={(e) => {
                      const next = [...form.photos];
                      next[i] = { ...ph, caption: e.target.value };
                      setForm({ ...form, photos: next });
                    }}
                    placeholder="Caption (e.g. Science Lab)"
                    className="h-10 w-full rounded-lg border border-outline-variant px-3 text-xs"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, photos: form.photos.filter((_: any, idx: number) => idx !== i) })
                    }
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-error-container text-on-error-container"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Step 9: Logo & Brochure */}
        {wizardStep === 9 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Official School Logo (JPG / PNG)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={form.logoUrl}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                  placeholder="Logo URL or Choose File ->"
                  className="h-11 flex-1 rounded-xl border border-outline-variant px-3.5 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-primary bg-surface-container-low px-4 text-xs font-extrabold text-primary whitespace-nowrap">
                  <Upload className="h-4 w-4" />
                  <span>{uploadingField === "logoUrl" ? "Uploading..." : "Choose File"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingField === "logoUrl"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, "logoUrl");
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                Information Brochure (PDF or DOC)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={form.brochureUrl}
                  onChange={(e) => setForm({ ...form, brochureUrl: e.target.value })}
                  placeholder="Brochure URL or Choose File ->"
                  className="h-11 flex-1 rounded-xl border border-outline-variant px-3.5 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-primary bg-surface-container-low px-4 text-xs font-extrabold text-primary whitespace-nowrap">
                  <Upload className="h-4 w-4" />
                  <span>{uploadingField === "brochureUrl" ? "Uploading..." : "Choose File"}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf"
                    className="hidden"
                    disabled={uploadingField === "brochureUrl"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, "brochureUrl");
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Step 10: Review & Submit */}
        {wizardStep === 10 && (
          <div className="rounded-2xl bg-surface-container-low border border-outline-variant/50 p-5">
            <h3 className="text-base font-extrabold text-primary">
              Profile Completion: {account?.profileCompletion ?? 20}%
            </h3>
            <p className="mt-1 text-xs text-on-surface-variant">
              Review your checklist below and click &ldquo;Submit Profile Edits for Admin Approval&rdquo; to send your
              updates to the Administrator.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {(account?.checklist || []).map((item: any) => (
                <div key={item.step} className="flex items-center gap-2 text-xs font-semibold">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${item.done ? "text-emerald-600" : "text-amber-500"}`}
                  />
                  <span className={item.done ? "text-on-surface" : "text-on-surface-variant"}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/40 pt-4">
          <button
            type="button"
            disabled={wizardStep <= 1}
            onClick={() => setWizardStep((s) => Math.max(1, s - 1))}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-outline-variant px-5 text-sm font-semibold text-on-surface-variant disabled:opacity-40"
          >
            Back
          </button>
          <div className="flex gap-2.5">
            {wizardStep < 10 && (
              <button
                type="button"
                onClick={() => setWizardStep((s) => Math.min(10, s + 1))}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-outline-variant px-4 text-sm font-semibold text-on-surface-variant"
              >
                Skip Step
              </button>
            )}
            <button
              type="button"
              disabled={savingProfile}
              onClick={() => handleSaveWizardStep(wizardStep < 10 ? wizardStep + 1 : 10)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container px-6 text-sm font-bold text-white shadow-sm disabled:opacity-60"
            >
              <span>
                {savingProfile
                  ? "Submitting..."
                  : wizardStep < 10
                    ? "Save & Continue"
                    : "Submit Profile Edits for Admin Approval"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
