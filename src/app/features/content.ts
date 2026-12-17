// Markup for /features, from the owner's grcmentor-features.html. Static and ours, so it is set as HTML;
// features-client.tsx wires up the montage, tabs, lightbox and badge explorer. __CTA__ is the sign-up link.
export const FEATURES_HTML = `<!-- HERO + VIDEO -->
<section class="hero">
  <div class="wrap">
    <span class="label p reveal">grcmentor features</span>
    <h1 class="reveal">You studied cybersecurity. <span>Now get ready to work in GRC.</span></h1>
    <p class="lede reveal">Do real GRC work for simulated organisations, get every task scored, and turn it into a CV, matched job roles and credentials you can show employers.</p>
    <div class="hero-actions reveal">
      <a class="btn btn-p" href="#features">See the features <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
      <a class="btn btn-o" href="__CTA__">Start GRC 101</a>
    </div>

    <!-- Intro video: set data-src (and optional data-captions .vtt / data-poster) to replace the screenshot montage -->
    <div class="player reveal" id="player" data-src="" data-captions="" data-poster="">
      <video id="video" muted autoplay loop playsinline preload="metadata" aria-label="grcmentor features introduction" hidden></video>
      <div class="montage" id="montage" role="img" aria-label="Tour of grcmentor features: engagements, scored tasks, method badges, CV, matching jobs and certificate">
        <div class="slide on" data-cap="Work simulated client engagements, step by step."><span class="slide-tag">Engagements</span><img src="/features/engagement-mapping.webp" alt=""></div>
        <div class="slide" data-cap="Every task you submit is scored against an answer key."><span class="slide-tag">Scored tasks</span><img src="/features/scored-tasks.webp" alt=""></div>
        <div class="slide" data-cap="Scores earn nine method badges. Nothing is awarded by hand."><span class="slide-tag">Method badges</span><img src="/features/badges.webp" alt=""></div>
        <div class="slide" data-cap="Your CV updates itself from the work you hand in."><span class="slide-tag">My CV</span><img src="/features/cv.webp" alt=""></div>
        <div class="slide" data-cap="See which GRC roles your work backs, and search live openings."><span class="slide-tag">Matching jobs</span><img src="/features/matching-jobs.webp" alt=""></div>
        <div class="slide" data-cap="Finish all 25 tasks and the exams for a verifiable certificate."><span class="slide-tag">Certificate</span><img src="/features/certificate.webp" alt=""></div>
      </div>
      
      <div class="cap" aria-hidden="true"><span id="capText">Work simulated client engagements, step by step.</span></div>
      <div class="ctrls">
        <button class="ctl" id="playBtn" aria-label="Pause video"><svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></button>
        <div class="bars" id="bars" aria-hidden="true"><b><i></i></b><b><i></i></b><b><i></i></b><b><i></i></b><b><i></i></b><b><i></i></b></div>
        <button class="ctl" id="ccBtn" aria-pressed="true" aria-label="Captions">CC</button>
      </div>
    </div>
    <details class="transcript">
      <summary>Read the video as text</summary>
      <ol>
        <li>Work simulated client engagements, step by step.</li>
        <li>Every task you submit is scored against an answer key.</li>
        <li>Scores earn nine method badges. Nothing is awarded by hand.</li>
        <li>Your CV updates itself from the work you hand in.</li>
        <li>See which GRC roles your work backs, and search live openings.</li>
        <li>Finish all 25 tasks and the exams for a verifiable certificate.</li>
      </ol>
    </details>
  </div>
</section>

<!-- SHORT PROBLEM STRIP -->
<section class="problem">
  <div class="wrap">
    <div class="problem-card reveal">
      <div>
        <span class="label">Why we built it</span>
        <h2>Graduation is close. The next step isn't clear.</h2>
        <p>Companies ask for experience you haven't had a chance to get. LinkedIn throws a hundred keywords at you. grcmentor gives you the practice, and the proof.</p>
      </div>
      <div class="pains">
        <div class="pain"><b>"Freshers need 1–3 years' experience?"</b><small>Job posts want practical work you can't get without a job.</small></div>
        <div class="pain"><b>"What do I put in an interview?"</b><small>A degree, but no real work to point to.</small></div>
        <div class="pain wide"><b>"Which of these keywords actually matter?"</b>
          <div class="kw"><span>ISO 27001</span><span>SOC 2</span><span>Risk register</span><span>Audit evidence</span><span>Control testing</span><span>Vendor risk</span><span>SoA</span><span>Annex A</span></div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- FEATURE NAV -->
<nav class="fnav" aria-label="Features">
  <ul>
    <li><a href="#f1"><i>01</i>Engagements</a></li>
    <li><a href="#f2"><i>02</i>Scored tasks</a></li>
    <li><a href="#f3"><i>03</i>Method badges</a></li>
    <li><a href="#f4"><i>04</i>My CV</a></li>
    <li><a href="#f5"><i>05</i>Matching jobs</a></li>
    <li><a href="#f6"><i>06</i>Lead Implementer</a></li>
    <li><a href="#f7"><i>07</i>Certificate</a></li>
  </ul>
</nav>

<section id="features">
  <div class="wrap">
    <div class="features-head reveal">
      <span class="label p">The features</span>
      <h2>Everything you need to go from student to job-ready</h2>
      <p>Real screens from the grcmentor platform. Click any screenshot to enlarge it.</p>
    </div>

    <!-- 01 -->
    <article class="feature" id="f1">
      <div class="copy reveal">
        <div class="fhead"><b>01</b><span class="label p">Simulated engagements</span></div>
        <h3>Get GRC experience before your first job</h3>
        <p class="what">Work through an ISO/IEC 27001 implementation for simulated organisations, like a customer-care office or an EdTech platform, and hand in the deliverables a GRC analyst would.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Solves the experience gap:</strong> real workflows, without needing a job first.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Clear skills:</strong> each step names the skill area and competency it builds.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Real deliverables:</strong> scope statements, gap analyses, decision logs.</span></li>
        </ul>
        <div class="example"><b>EXAMPLE</b>Write the ISMS scope statement with its process owners, explain your choices in the decision log, and hand both in.</div>
      </div>
      <div class="visual reveal">
        <div class="tabs" role="tablist" aria-label="Engagement screens">
          <button class="tab" role="tab" aria-selected="true" aria-controls="p1">Framework mapping</button>
          <button class="tab" role="tab" aria-selected="false" aria-controls="p2" tabindex="-1">Scope &amp; gap analysis</button>
          <button class="tab" role="tab" aria-selected="false" aria-controls="p3" tabindex="-1">Second client</button>
        </div>
        <div class="pane on" id="p1" role="tabpanel"><div class="shot" tabindex="0" role="button" aria-label="Enlarge: engagement steps and deliverables"><img loading="lazy" src="/features/engagement-mapping.webp" alt="Completed engagement steps: mapping the ISO/IEC 27000 family, and recording internal and external issues and interested parties, each with skill area, competency and deliverables handed in."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div></div>
        <div class="pane" id="p2" role="tabpanel"><div class="shot" tabindex="0" role="button" aria-label="Enlarge: scope statement and gap analysis"><img loading="lazy" src="/features/engagement-scope.webp" alt="Engagement steps for an ISMS scope statement and a baseline gap analysis of clauses 4 to 10, with deliverables and decision logs."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div></div>
        <div class="pane" id="p3" role="tabpanel"><div class="shot" tabindex="0" role="button" aria-label="Enlarge: Ilmera Educational Solutions engagement"><img loading="lazy" src="/features/engagement-second-client.webp" alt="A second simulated engagement, Ilmera Educational Solutions, an EdTech platform handling student data."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div></div>
      </div>
    </article>

    <!-- 02 -->
    <article class="feature flip" id="f2">
      <div class="copy reveal">
        <div class="fhead"><b>02</b><span class="label p">Scored tasks</span></div>
        <h3>Know exactly how good your work is</h3>
        <p class="what">Submit a task on the Working Desk and its score is released straight away: the share of your decisions, Inbox replies and checked rows that match the answer key, out of 100.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Instant, consistent feedback:</strong> no waiting, no guessing.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Clear targets:</strong> 65 to count, an 85 average (none below 75) for distinction.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Track progress:</strong> tasks submitted, badges earned, distinctions.</span></li>
        </ul>
        <div class="example"><b>EXAMPLE</b>Submit F2.2, see a score of 81, and know which tasks to push to reach distinction.</div>
      </div>
      <div class="visual reveal">
        <span class="tag" style="left:-14px;top:22%">Progress at a glance</span>
        <span class="tag" style="right:-12px;top:52%">The scoring rule, in plain words</span>
        <div class="shot crop" style="--ar:16/10" tabindex="0" role="button" aria-label="Enlarge: badges overview and scoring rules"><img loading="lazy" src="/features/scored-tasks.webp" alt="Badges page header: counters for method badges earned, distinctions, tasks submitted (5 of 25) and method portfolio, with the rules for earning a badge and how a task's score is released."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div>
      </div>
    </article>

    <!-- 03 -->
    <article class="feature" id="f3" style="display:block">
      <div class="copy reveal" style="max-width:780px">
        <div class="fhead"><b>03</b><span class="label p">Method badges</span></div>
        <h3>From keyword confusion to nine skills you can prove</h3>
        <p class="what">Each badge is one family of GRC work, from risk to control testing to third-party risk, earned automatically from your scored tasks. Earn all nine and you get the capstone. Pick a badge below.</p>
      </div>
      <div class="explorer reveal">
        <div class="ex-grid">
          <div class="hexes" id="hexes" role="tablist" aria-label="Method badges"></div>
          <div class="ex-detail" id="exDetail" role="tabpanel" aria-live="polite"></div>
        </div>
      </div>
    </article>

    <!-- 04 -->
    <article class="feature flip" id="f4">
      <div class="copy reveal">
        <div class="fhead"><b>04</b><span class="label p">My CV</span></div>
        <h3>A CV that builds itself as you work</h3>
        <p class="what">Your deliverables are compiled into a CV with a professional summary, knowledge areas, badge progress and an engagement timeline. Download it or share a link.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Words recruiters recognise:</strong> e.g. "baseline gap analysis of clauses 4–10".</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Always up to date:</strong> auto-synced from your submitted work.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Honest and specific:</strong> labelled as simulated engagements, every claim backed by a deliverable.</span></li>
        </ul>
        <div class="example"><b>EXAMPLE</b>Before an interview, use your engagement timeline to answer "tell me about a gap analysis you've done".</div>
      </div>
      <div class="visual reveal">
        <span class="tag" style="right:-10px;top:6%">Auto-synced from your work</span>
        <div class="shot" tabindex="0" role="button" aria-label="Enlarge: My CV"><img loading="lazy" src="/features/cv.webp" alt="My CV page marked auto-synced from your work, with download and share buttons, a professional summary, knowledge areas and method badge progress."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div>
      </div>
    </article>

    <!-- 05 -->
    <article class="feature" id="f5">
      <div class="copy reveal">
        <div class="fhead"><b>05</b><span class="label p">Matching jobs</span></div>
        <h3>See which GRC roles your work already backs</h3>
        <p class="what">Common entry-level GRC roles, from GRC Analyst to Third-Party Risk Analyst, each with the duties job posts usually list, matched to the Working Desk tasks you've submitted. One click searches live openings on LinkedIn or Indeed.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Ends the scroll-and-guess:</strong> know which roles fit before you open LinkedIn.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>A match score for every role:</strong> from "Not started" to strong matches at 80+, rising as you submit work.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>"Why this match":</strong> see the duties behind the score, then save roles to come back to.</span></li>
        </ul>
        <div class="example"><b>EXAMPLE</b>Your submitted tasks give GRC Analyst a 40 "Emerging match". Open "Why this match", then search GRC Analyst openings on LinkedIn.</div>
        <p class="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>These are role profiles, not vacancies. grcmentor links you to live openings on job sites.</p>
      </div>
      <div class="visual reveal">
        <span class="tag" style="right:-10px;top:30%">Match score per role</span>
        <span class="tag" style="left:-12px;bottom:22%">Search live openings in one click</span>
        <div class="shot" tabindex="0" role="button" aria-label="Enlarge: Matching jobs"><img loading="lazy" src="/features/matching-jobs.webp" alt="Matching jobs page: 5 of 25 desk tasks submitted, 3 of 8 roles your work backs, 0 strong matches. Role cards for GRC Analyst (40, emerging match), Policy and Governance Analyst (25), Compliance Analyst (20) and others, each with Find openings on LinkedIn, Indeed, Save and Why this match."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div>
      </div>
    </article>

    <!-- 06 -->
    <article class="feature flip" id="f6">
      <div class="copy reveal">
        <div class="fhead"><b>06</b><span class="label p">ISO/IEC 27001 Lead Implementer prep</span></div>
        <h3>Prepare for ISO/IEC 27001 Lead Implementer while you work</h3>
        <p class="what">GRC 101 takes an ISO/IEC 27001 management system from scope to certification readiness. The Lead Implementer topics are built into your tasks, so you practise the role and its exam by doing the work.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Learn by implementing:</strong> scope, risk, Statement of Applicability, internal audit, certification readiness.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Practice for the exam</strong> comes with the track.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>The standard employers name:</strong> every role in Matching jobs lists ISO/IEC 27001:2022 under "Posts often ask for".</span></li>
        </ul>
        <div class="example"><b>EXAMPLE</b>Build a Statement of Applicability against the 93 Annex A controls in your tasks, then go over the same topic as exam practice.</div>
        <p class="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>The Lead Implementer certificate itself is awarded by an accredited exam body, not by grcmentor.</p>
      </div>
      <div class="visual reveal">
        <div class="li-card">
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
    <article class="feature" id="f7" style="border-bottom:0">
      <div class="copy reveal">
        <div class="fhead"><b>07</b><span class="label p">Certificate</span></div>
        <h3>Finish with a credential anyone can verify</h3>
        <p class="what">Submit all 25 tasks and pass the timed exams to earn the Foundation Programme certificate, with your scores, a credential ID and a QR code that links to a verification page.</p>
        <ul class="points">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Shows real numbers:</strong> tasks, average score and exam results.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Verifiable in seconds:</strong> credential ID and QR code.</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg><span><strong>Valid for three years</strong> from the issue date.</span></li>
        </ul>
        <div class="example"><b>EXAMPLE</b>Add the certificate to LinkedIn with its credential ID so recruiters can check it.</div>
        <p class="note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>A grcmentor training credential, not an ISO/IEC 27001 certification, and not issued or endorsed by ISO, IEC or any accreditation body.</p>
      </div>
      <div class="visual reveal">
        <span class="tag" style="left:-12px;bottom:18%">Credential ID + QR to verify</span>
        <div class="shot" tabindex="0" role="button" aria-label="Enlarge: certificate of completion"><img loading="lazy" src="/features/certificate.webp" alt="grcmentor Certificate of Completion, Foundation Programme: 25 of 25 tasks, average score 72, Foundation Gate Exam 87 percent passed, Final Exam and Practical Station 82 percent passed, with credential ID and QR code."><span class="zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg></span></div>
      </div>
    </article>
  </div>
</section>

<!-- CTA -->
<section class="cta">
  <div class="wrap">
    <div class="cta-box reveal">
      <h2>Your GRC career doesn't have to start with confusion.</h2>
      <p>Build the practical skills, evidence and confidence organisations expect from new GRC professionals.</p>
      <div class="hero-actions">
        <a class="btn btn-w" href="__CTA__">Start your GRC journey <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
        <a class="btn btn-ow" href="/">Explore grcmentor</a>
      </div>
    </div>
  </div>
</section>
`;
