import { motion } from "motion/react";

import { PageLead, Section, SiteShell } from "../../components/site/SiteChrome";
import { reveal } from "../../lib/motion";

const LIMITS = [
  "Small dataset: 299 patients from one hospital in one period. Results may not hold for other populations.",
  "No external validation: the model was never tested on data from a different hospital.",
  "Simulated quantum circuit: experiments run on a noise-free simulator, not on quantum hardware.",
  "Wide fold-to-fold variation: differences of a few hundredths in ROC-AUC between models are not statistically meaningful.",
  "Scores are not calibrated probabilities unless the calibration check passes.",
];

const STORED: [string, string][] = [
  ["Your account", "Name and email you sign up with, managed by Supabase Auth. Passwords are never visible to the app."],
  ["Saved predictions", "The patient name you enter, the eleven clinical values, the score, the model version and the time. Readable only by your account (row-level security)."],
  ["Live previews", "Not stored. Live mode sends values to the model and discards them after replying."],
  ["Never collected", "Dates of birth, hospital numbers, contact details or any identifier beyond the name you choose to enter. Use a short name or initials if you prefer."],
];

export default function ResponsibleUsePage() {
  return (
    <SiteShell>
      <PageLead eyebrow="Responsible use" title="Built for learning and research, not for the clinic">
        QHeartNet is an academic prototype. This page explains its intended use, its limits and exactly what data the platform keeps.
      </PageLead>

      <Section eyebrow="Intended use" title="Who should use it, and how">
        <div className="grid gap-px sm:grid-cols-2">
          <motion.div variants={reveal} className="hover-tile bg-layer p-6 transition-colors duration-[110ms] hover:bg-layer-hover">
            <p className="text-[16px] font-semibold">Appropriate</p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-[14px] leading-relaxed text-text-2">
              <li>Studying how hybrid quantum–classical models are built and evaluated</li>
              <li>Comparing quantum and classical approaches on the same data</li>
              <li>Demonstrations, project reviews and teaching</li>
            </ul>
          </motion.div>
          <motion.div variants={reveal} className="hover-tile bg-layer p-6 transition-colors duration-[110ms] hover:bg-layer-hover">
            <p className="text-[16px] font-semibold">Not appropriate</p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-[14px] leading-relaxed text-text-2">
              <li>Diagnosing, treating or triaging real patients</li>
              <li>Replacing clinical judgement in any form</li>
              <li>Claims that quantum models outperform classical ones</li>
            </ul>
          </motion.div>
        </div>
      </Section>

      <Section eyebrow="Limitations" title="What to keep in mind" tone="layer">
        <ol className="max-w-3xl">
          {LIMITS.map((l, i) => (
            <motion.li key={l} variants={reveal} className="flex gap-5 border-b border-border py-5 text-[16px] leading-relaxed text-text-2 last:border-0">
              <span className="font-mono text-[14px] text-blue">0{i + 1}</span>{l}
            </motion.li>
          ))}
        </ol>
      </Section>

      <Section eyebrow="Privacy" title="What the platform stores">
        <dl className="grid gap-px bg-border sm:grid-cols-2">
          {STORED.map(([t, d]) => (
            <motion.div key={t} variants={reveal} className="hover-tile bg-bg p-6 transition-colors duration-[110ms] hover:bg-layer">
              <dt className="text-[16px] font-semibold">{t}</dt>
              <dd className="mt-2 text-[14px] leading-relaxed text-text-2">{d}</dd>
            </motion.div>
          ))}
        </dl>
        <motion.p variants={reveal} className="mt-8 max-w-3xl text-[14px] leading-relaxed text-text-2">
          Row-level security in the database means each signed-in user can read only their own saved predictions. The server's database key never
          reaches the browser.
        </motion.p>
      </Section>

      <Section eyebrow="Honest reporting" title="How results are kept truthful" tone="layer">
        <motion.ul variants={reveal} className="max-w-3xl list-disc space-y-3 pl-5 text-[16px] leading-relaxed text-text-2">
          <li>Every metric in the app is read from the training pipeline's output files; none are typed in by hand.</li>
          <li>Preprocessing and feature selection are fitted inside training folds only, so test patients never influence the model.</li>
          <li>Confidence percentages are hidden unless the model passes a calibration check.</li>
        </motion.ul>
      </Section>
    </SiteShell>
  );
}
