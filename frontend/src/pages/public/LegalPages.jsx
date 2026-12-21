export function PrivacyPolicyPage() {
  return (
    <div className="py-16">
      <div className="solven-container max-w-3xl">
        <div className="solven-card p-8 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#2B44CC]">Legal</p>
          <h1 className="mt-2 font-heading text-3xl font-extrabold text-[#18246A]">Privacy Policy</h1>
          <p className="mt-2 text-xs text-[#6B7299]">Last updated: {new Date().getFullYear()}</p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#3B4266]">
            <section>
              <h2 className="font-heading text-lg font-bold text-[#18246A]">1. Information We Collect</h2>
              <p className="mt-2">
                SOLVENN collects personal details you voluntarily provide during admission registration,
                account setup, payment verification, and coursework submission—including your full name,
                email address, phone number, profile photograph, attendance logs, and submitted project files.
              </p>
            </section>
            <section>
              <h2 className="font-heading text-lg font-bold text-[#18246A]">2. How We Use Information</h2>
              <p className="mt-2">
                We use your records exclusively to process applications, verify tuition payments via Paystack,
                deliver live classes, evaluate assignments, track academic attendance, issue verifiable
                certificates, and send essential academy notifications through Resend.
              </p>
            </section>
            <section>
              <h2 className="font-heading text-lg font-bold text-[#18246A]">3. Security & Third-Party Processors</h2>
              <p className="mt-2">
                Authentication is secured through Firebase Authentication, payments are processed directly
                through Paystack (SOLVENN never stores raw payment card details), and uploaded learning
                files are hosted securely via Cloudinary. Role-based access controls protect all portal records.
              </p>
            </section>
            <section>
              <h2 className="font-heading text-lg font-bold text-[#18246A]">4. Contact</h2>
              <p className="mt-2">
                For privacy requests or data deletion inquiries, contact admissions@solvenn.academy.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="py-16">
      <div className="solven-container max-w-3xl">
        <div className="solven-card p-8 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#2B44CC]">Legal</p>
          <h1 className="mt-2 font-heading text-3xl font-extrabold text-[#18246A]">
            Terms and Conditions
          </h1>
          <p className="mt-2 text-xs text-[#6B7299]">Last updated: {new Date().getFullYear()}</p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#3B4266]">
            <section>
              <h2 className="font-heading text-lg font-bold text-[#18246A]">1. Admissions & Enrolment</h2>
              <p className="mt-2">
                Submitting an application and completing tuition payment initiates admissions review.
                Access to the SOLVENN Student Portal and live cohort classes is granted upon formal
                administrative approval.
              </p>
            </section>
            <section>
              <h2 className="font-heading text-lg font-bold text-[#18246A]">2. Tuition & Payments</h2>
              <p className="mt-2">
                All tuition fees, deposits, and instalment plans are processed in the configured currency
                through Paystack and verified server-side. Official receipts are generated upon confirmation.
              </p>
            </section>
            <section>
              <h2 className="font-heading text-lg font-bold text-[#18246A]">3. Academic Integrity & Conduct</h2>
              <p className="mt-2">
                Learners are expected to attend scheduled live classes, submit original assignment work,
                and uphold respectful engineering collaboration across all SOLVENN cohorts.
              </p>
            </section>
            <section>
              <h2 className="font-heading text-lg font-bold text-[#18246A]">4. Certification</h2>
              <p className="mt-2">
                Official SOLVENN Certificates of Completion are awarded to students who satisfy the
                published attendance, curriculum progress, grading, and tuition clearance criteria.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
