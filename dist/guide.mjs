export const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;

// Small two-ink drawings for the career index.
const prints = {
 design:`<rect x="7" y="6" width="52" height="38" rx="4" fill="var(--tint)"/><path d="M7 15h52M13 10h1m5 0h1M14 23h14v14H14zM35 24h17m-17 6h17m-17 6h10"/>`,
 code: `<path fill="white" d="M11 39V10q0-3 3-3h41q3 0 3 3v29"/><path fill="var(--tint)" d="M15 11h39v24H15zM3 39h63l-5 5H9z"/><path d="m27 18-6 5 6 5m14-10 6 5-6 5m-9 2 5-14m-8 23 1 2h9l1-2"/>`,
 data: `<path fill="var(--tint)" d="M9 29h10v15H9zM27 21h10v23H27zM45 11h10v33H45z"/><path d="M4 44h58M6 24l16-13 10 3L47 3m-9 0h9l-2 7"/><path stroke-width="1" d="M10 38l8-7m-8 11 8-7m-4 8 4-4m10-9 8-7m-8 11 8-7m-8 11 8-7m-8 11 8-7m-4 8 4-4m10-19 8-7m-8 11 8-7m-8 11 8-7m-8 11 8-7m-8 11 8-7m-8 11 8-7m-6 9 6-5"/>`,
 cloud:`<path fill="var(--tint)" d="M16 35a10 10 0 1 1 1-20A16 16 0 0 1 48 17a9 9 0 1 1 1 18Z"/><path d="M17 15q5 0 8 5m23-3q-4 0-7 3M13 39h20m7 0h10M25 43h19m9-4h4"/><path stroke-width="1.1" d="m10 29 4-4m-2 6 6-6m-3 7 7-7m-3 7 6-6m-2 6 4-4m1 4 3-3m1 3 3-3m1 3 3-3m1 3 3-3m1 3 3-3"/>`,
 shield:`<path fill="var(--tint)" d="M34 3q10 6 21 7 0 25-21 36Q13 35 13 10q11-1 21-7Z"/><path d="M34 8q9 5 16 6-2 17-16 26-14-9-16-26 7-1 16-6Z"/><path fill="white" d="M27 21h14v10H27z"/><path d="M30 21v-3a4 4 0 0 1 8 0v3m-4 4v2M5 17l4 2m-5 6h5m0 8 4-2m50-14-4 2m5 6h-5m0 8-4-2"/>`,
};
export const fields={code:'Software development',data:'Data & machine learning',cloud:'Cloud & operations',shield:'Cybersecurity',design:'Product design'};
export const fieldOf=title=>/Designer/.test(title)?'design':/Cloud|DevOps/.test(title)?'cloud':/Security|Cyber/.test(title)?'shield':/Data|Machine|AI Engineer/.test(title)?'data':'code';
export function printFor(title){
 const kind=fieldOf(title);
 return `<svg class="print ${kind}" aria-hidden="true" viewBox="0 0 68 50">${prints[kind]}</svg>`;
}

export const popular = ['Frontend Developer','Data Analyst','Cloud Engineer','Cybersecurity Analyst'];

export const dialogs = {
 guide:`<h2 id="modal-heading">How it works</h2>
 <ol class="notes">
  <li><strong>Choose a role</strong>Start with a suggested role or enter your own. You can adjust the required skills to match a job listing.</li>
  <li><strong>Find your gaps</strong>List what you already know. Your plan shows which skills to work on next.</li>
  <li><strong>Build your portfolio</strong>Follow a lesson, try the practice task, and save a project or a link as evidence.</li>
 </ol><button class="primary" data-wizard>Build my skill plan ${icon('arrow')}</button>`,
 sample:`<div class="eyebrow">Sample plan</div><h2 id="modal-heading">Cloud Engineer</h2>
 <p>Here’s a plan for someone who already knows Linux and networking.</p>
 <progress aria-label="Example skills" value="2" max="4"></progress>
 <p class="muted">2 of 4 skills covered</p>
 <ul class="requirements"><li>Linux <span class="good">Already know</span></li><li>Networking <span class="good">Already know</span></li>
 <li>Cloud fundamentals <span class="gap">Learn next</span></li><li>Identity and access management <span class="gap">To learn</span></li></ul>
 <div class="card"><h3>First project</h3>Draw a map of a small web app showing where it stores data, runs code, and connects to the internet.</div>
 <button class="primary" data-wizard>Build my own plan ${icon('arrow')}</button>`,
 privacy:`<h2 id="modal-heading">Your data</h2><p>Guest profiles and plans stay in this browser. When you sign in, SkillBridge saves your profile, roles, courses, progress and evidence in your account so you can access them on other devices. Résumé files stay on this device.</p>
 <p>You can remove your résumé under Manage résumé. Clearing site data removes local work. To erase your online plan, use Delete account.</p>
 <p>Proof drafts stay in this tab until you save or close it. A file read once for a comparison is never saved. Comparison text clears when you leave. Links to lessons and employers open external sites.</p>`
};
