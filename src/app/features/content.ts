// Markup for /features, from the owner's grcmentor-features.html. Static and ours, so it is set as HTML;
// features-client.tsx wires up the montage, tabs, lightbox and badge explorer. __CTA__ is the sign-up link.
export const FEATURES_HTML = `<!-- HERO + VIDEO -->
<section class="hero">
  <div class="wrap">
    <span class="label p">grcmentor features</span>
    <h1>You studied cybersecurity. Now get ready to work in GRC.</h1>
    <p class="lede">Do real GRC work for simulated organisations, get every task scored, and turn it into a CV, matched job roles and credentials you can show employers.</p>
    <div class="hero-actions">
      <a class="btn btn-p" href="#features">See the features <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
      <a class="btn btn-o" href="__CTA__">Start GRC 101</a>
    </div>

  </div>
</section>
__VIDEO__

<!-- SHORT PROBLEM STRIP -->
<section class="problem">
  <div class="wrap">
    <div class="problem-card">
      <div class="reveal">
        <span class="label">Why we built it</span>
        <h2 data-decode>Graduation is close. The next step isn't clear.</h2>
        <p>Companies ask for experience you haven't had a chance to get. LinkedIn throws a hundred keywords at you. grcmentor gives you the practice, and the proof.</p>
      </div>
      <div class="pains">
        <div class="pain reveal" data-glow><b>"Freshers need 1–3 years' experience?"</b><small>Job posts want practical work you can't get without a job.</small></div>
        <div class="pain reveal" data-glow><b>"What do I put in an interview?"</b><small>A degree, but no real work to point to.</small></div>
        <div class="pain wide reveal" data-glow><b>"Which of these keywords actually matter?"</b>
          <div class="kw"><span>ISO 27001</span><span>SOC 2</span><span>Risk register</span><span>Audit evidence</span><span>Control testing</span><span>Vendor risk</span><span>SoA</span><span>Annex A</span></div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="features">
<nav class="fnav" aria-label="Features">
  <ul>
    <li><a href="#f1">Engagements</a></li>
    <li><a href="#f2">Scored tasks</a></li>
    <li><a href="#f3">Method badges</a></li>
    <li><a href="#f4">My CV</a></li>
    <li><a href="#f5">Matching jobs</a></li>
    <li><a href="#f6">Lead Implementer</a></li>
    <li><a href="#f7">Certificate</a></li>
  </ul>
</nav>
    <div class="features-head reveal">
      <span class="label p">The features</span>
      <h2 data-decode>Everything you need to go from student to job-ready</h2>
      <p>Real screens from the grcmentor platform. Click any screenshot to enlarge it.</p>
    </div>

    <!-- 01 -->
    <article class="feature" id="f1">
      <div class="copy reveal">
        <span class="label p">Simulated engagements</span>
        <h3 data-decode>Get GRC experience before your first job</h3>
        <p class="what">Work through an ISO/IEC 27001 implementation for simulated organisations, like a customer-care office or an EdTech platform, and hand in the deliverables a GRC analyst would.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Solves the experience gap:</strong> real workflows, without needing a job first.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Clear skills:</strong> each step names the skill area and competency it builds.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Real deliverables:</strong> scope statements, gap analyses, decision logs.</span></li>
        </ul>
        <div class="example"><b>For example:</b> write the ISMS scope statement with its process owners, explain your choices in the decision log, and hand both in.</div>
      </div>
      <div class="visual reveal">
        <div class="tabs" role="tablist" aria-label="Engagement screens">
          <button class="tab" role="tab" aria-selected="true" aria-controls="p1">Framework mapping</button>
          <button class="tab" role="tab" aria-selected="false" aria-controls="p2" tabindex="-1">Scope &amp; gap analysis</button>
          <button class="tab" role="tab" aria-selected="false" aria-controls="p3" tabindex="-1">Second client</button>
        </div>
        <div class="pane on" id="p1" role="tabpanel"><div class="shot" data-glow data-tilt tabindex="0" role="button" aria-label="Enlarge: engagement steps and deliverables"><img loading="lazy" src="/features/engagement-mapping.webp" alt="Completed engagement steps: mapping the ISO/IEC 27000 family, and recording internal and external issues and interested parties, each with skill area, competency and deliverables handed in."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div></div>
        <div class="pane" id="p2" role="tabpanel"><div class="shot" data-glow data-tilt tabindex="0" role="button" aria-label="Enlarge: scope statement and gap analysis"><img loading="lazy" src="/features/engagement-scope.webp" alt="Engagement steps for an ISMS scope statement and a baseline gap analysis of clauses 4 to 10, with deliverables and decision logs."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div></div>
        <div class="pane" id="p3" role="tabpanel"><div class="shot" data-glow data-tilt tabindex="0" role="button" aria-label="Enlarge: Ilmera Educational Solutions engagement"><img loading="lazy" src="/features/engagement-second-client.webp" alt="A second simulated engagement, Ilmera Educational Solutions, an EdTech platform handling student data."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div></div>
      </div>
    </article>

    <!-- 02 -->
    <article class="feature flip" id="f2">
      <div class="copy reveal">
        <span class="label p">Scored tasks</span>
        <h3 data-decode>Know exactly how good your work is</h3>
        <p class="what">Submit a task on the Working Desk and its score is released straight away: the share of your decisions, Inbox replies and checked rows that match the answer key, out of 100.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Instant, consistent feedback:</strong> no waiting, no guessing.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Clear targets:</strong> 65 to count, an 85 average (none below 75) for distinction.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Track progress:</strong> tasks submitted, badges earned, distinctions.</span></li>
        </ul>
        <div class="example"><b>For example:</b> submit F2.2, see a score of 81, and know which tasks to push to reach distinction.</div>
      </div>
      <div class="visual reveal">
        <span class="tag" style="left:-14px;top:22%">Progress at a glance</span>
        <span class="tag" style="right:-12px;top:52%">The scoring rule, in plain words</span>
        <div class="shot crop" data-glow data-tilt style="--ar:16/10" tabindex="0" role="button" aria-label="Enlarge: badges overview and scoring rules"><img loading="lazy" src="/features/scored-tasks.webp" alt="Badges page header: counters for method badges earned, distinctions, tasks submitted (5 of 25) and method portfolio, with the rules for earning a badge and how a task's score is released."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div>
      </div>
    </article>

    <!-- 03 -->
    <article class="feature" id="f3" style="display:block">
      <div class="copy reveal" style="max-width:780px">
        <span class="label p">Method badges</span>
        <h3 data-decode>From keyword confusion to nine skills you can prove</h3>
        <p class="what">Each badge is one family of GRC work, from risk to control testing to third-party risk, earned automatically from your scored tasks. Earn all nine and you get the capstone. Pick a badge below.</p>
      </div>
      <div class="explorer reveal">
        <div class="ex-grid" id="badgeExplorer"></div>
      </div>
    </article>

    <!-- 04 -->
    <article class="feature flip" id="f4">
      <div class="copy reveal">
        <span class="label p">My CV</span>
        <h3 data-decode>A CV that builds itself as you work</h3>
        <p class="what">Your deliverables are compiled into a CV with a professional summary, knowledge areas, badge progress and an engagement timeline. Download it or share a link.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Words recruiters recognise:</strong> e.g. "baseline gap analysis of clauses 4–10".</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Always up to date:</strong> auto-synced from your submitted work.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Honest and specific:</strong> labelled as simulated engagements, every claim backed by a deliverable.</span></li>
        </ul>
        <div class="example"><b>For example:</b> before an interview, use your engagement timeline to answer "tell me about a gap analysis you've done".</div>
      </div>
      <div class="visual reveal">
        <div class="shot" data-glow data-tilt tabindex="0" role="button" aria-label="Enlarge: My CV"><img loading="lazy" src="/features/cv.webp" alt="My CV page marked auto-synced from your work, with download and share buttons, a professional summary, knowledge areas and method badge progress."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div>
      </div>
    </article>

    <!-- 05 -->
    <article class="feature" id="f5">
      <div class="copy reveal">
        <span class="label p">Matching jobs</span>
        <h3 data-decode>See which GRC roles your work already backs</h3>
        <p class="what">Common entry-level GRC roles, from GRC Analyst to Third-Party Risk Analyst, each with the duties job posts usually list, matched to the Working Desk tasks you've submitted. One click searches live openings on LinkedIn or Indeed.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Ends the scroll-and-guess:</strong> know which roles fit before you open LinkedIn.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>A match score for every role:</strong> from "Not started" to strong matches at 80+, rising as you submit work.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>"Why this match":</strong> see the duties behind the score, then save roles to come back to.</span></li>
        </ul>
        <div class="example"><b>For example:</b> your submitted tasks give GRC Analyst a 40 "Emerging match". Open "Why this match", then search GRC Analyst openings on LinkedIn.</div>
        <p class="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>These are role profiles, not vacancies. grcmentor links you to live openings on job sites.</p>
      </div>
      <div class="visual reveal">
        <div class="shot" data-glow data-tilt tabindex="0" role="button" aria-label="Enlarge: Matching jobs"><img loading="lazy" src="/features/matching-jobs.webp" alt="Matching jobs page: 5 of 25 desk tasks submitted, 3 of 8 roles your work backs, 0 strong matches. Role cards for GRC Analyst (40, emerging match), Policy and Governance Analyst (25), Compliance Analyst (20) and others, each with Find openings on LinkedIn, Indeed, Save and Why this match."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div>
      </div>
    </article>

    <!-- 06 -->
    <article class="feature flip" id="f6">
      <div class="copy reveal">
        <span class="label p">ISO/IEC 27001 Lead Implementer prep</span>
        <h3 data-decode>Prepare for ISO/IEC 27001 Lead Implementer while you work</h3>
        <p class="what">GRC 101 takes an ISO/IEC 27001 management system from scope to certification readiness. The Lead Implementer topics are built into your tasks, so you practise the role and its exam by doing the work.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Learn by implementing:</strong> scope, risk, Statement of Applicability, internal audit, certification readiness.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Practice for the exam</strong> comes with the track.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>The standard employers name:</strong> every role in Matching jobs lists ISO/IEC 27001:2022 under "Posts often ask for".</span></li>
        </ul>
        <div class="example"><b>For example:</b> build a Statement of Applicability against the 93 Annex A controls in your tasks, then go over the same topic as exam practice.</div>
        <p class="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>The Lead Implementer certificate itself is awarded by an accredited exam body, not by grcmentor.</p>
      </div>
      <div class="visual reveal">
        <div class="li-card" data-glow>
          <div class="li-head"><span class="li-badge">ISO/IEC 27001:2022</span><h4>Lead Implementer topics in GRC 101</h4><p>Practised inside your Working Desk tasks</p></div>
          <ol class="li-steps">
            <li><i>1</i><div><b>ISMS scope</b><small>Scope statement, boundaries, process owners</small></div><span class="chip">Process Documentation</span></li>
            <li><i>2</i><div><b>Risk assessment &amp; treatment</b><small>Risk register, treatment plan, acceptance</small></div><span class="chip">Governance &amp; Risk</span></li>
            <li><i>3</i><div><b>Statement of Applicability</b><small>Risks mapped to 93 Annex A controls</small></div><span class="chip">Compliance &amp; Audit</span></li>
            <li><i>4</i><div><b>Internal audit</b><small>Audit programme and nonconformities</small></div><span class="chip">Compliance &amp; Audit</span></li>
            <li><i>5</i><div><b>Certification readiness</b><small>Answering a certification body's findings</small></div><span class="chip ok">✓ Exam practice</span></li>
          </ol>
        </div>
      </div>
    </article>

    <!-- 07 -->
    <article class="feature" id="f7">
      <div class="copy reveal">
        <span class="label p">Certificate</span>
        <h3 data-decode>Finish with a credential anyone can verify</h3>
        <p class="what">Submit all 25 tasks and pass the timed exams to earn the Foundation Programme certificate, with your scores, a credential ID and a QR code that links to a verification page.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Shows real numbers:</strong> tasks, average score and exam results.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Verifiable in seconds:</strong> credential ID and QR code.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Valid for three years</strong> from the issue date.</span></li>
        </ul>
        <div class="example"><b>For example:</b> add the certificate to LinkedIn with its credential ID so recruiters can check it.</div>
        <p class="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>A grcmentor training credential, not an ISO/IEC 27001 certification, and not issued or endorsed by ISO, IEC or any accreditation body.</p>
      </div>
      <div class="visual reveal">
        <div class="shot" data-glow data-tilt tabindex="0" role="button" aria-label="Enlarge: certificate of completion"><img loading="lazy" src="/features/certificate.webp" alt="grcmentor Certificate of Completion, Foundation Programme: 25 of 25 tasks, average score 72, Foundation Gate Exam 87 percent passed, Final Exam and Practical Station 82 percent passed, with credential ID and QR code."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div>
      </div>
    </article>
</section>

<!-- CTA -->
<section class="cta">
  <div class="wrap">
    <div class="cta-box">
     <div>
      <h2 data-decode>Your GRC career doesn't have to start with confusion.</h2>
      <p>Build the practical skills, evidence and confidence organisations expect from new GRC professionals.</p>
      <div class="hero-actions">
        <a class="btn btn-w" href="__CTA__">Start your GRC journey <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
        <a class="btn btn-ow" href="/">Explore grcmentor</a>
      </div>
     </div>
      <div class="fan" aria-hidden="true"><img loading="lazy" src="/features/scored-tasks.webp" alt=""><img loading="lazy" src="/features/cv.webp" alt=""><img loading="lazy" src="/features/certificate.webp" alt=""></div>
    </div>
  </div>
</section>
`;
