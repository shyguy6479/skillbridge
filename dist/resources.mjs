import {normalize} from './model.mjs';
export const rolePresets=[
 ['Cloud Computing Engineer','Cloud fundamentals, Networking, Linux, Identity and access management'],
 ['Cloud Support Engineer','Cloud fundamentals, Networking, Linux, Troubleshooting'],
 ['Cybersecurity Analyst','Cybersecurity fundamentals, Networking, Security operations, Identity and access management'],
 ['Security Operations Analyst','Cybersecurity fundamentals, Networking, Security operations, Incident response'],
 ['Machine Learning Intern','Python, SQL, Git, Model training, Model evaluation'],
 ['Data Analyst Intern','SQL, Python, Data visualisation, Statistics'],
 ['Data Engineer','Python, SQL, Git, Data pipelines'],
 ['Frontend Developer','HTML, CSS, JavaScript, Git, Accessibility'],
 ['Backend Developer','Python, SQL, Git, API design'],
 ['DevOps Engineer','Linux, Git, Containers, Cloud fundamentals'],
 ['Software Engineer','Programming fundamentals, Data structures, Git, Software testing, API design'],
 ['Full Stack Developer','HTML, CSS, JavaScript, Git, API design, SQL'],
 ['AI Engineer','Python, Machine learning, Model evaluation, API design, Git'],
 ['Data Scientist','Python, SQL, Statistics, Machine learning, Data visualisation'],
 ['Java Developer','Java, SQL, Git, API design, Software testing'],
 ['React Developer','HTML, CSS, JavaScript, React, Git, Accessibility'],
 ['Python Developer','Python, Git, SQL, API design, Software testing'],
 ['UX Designer','User research, Figma, Prototyping, Usability testing, Accessibility'],
 ['Software Tester','Software testing, Git, API design, Accessibility']
];
export const degreeOptions=['Secondary School Certificate / Grade 10','Higher Secondary Certificate / Grade 12','Industrial Training Institute Certificate','Diploma in Engineering or Technology','Associate Degree','Bachelor of Technology','Bachelor of Engineering','Bachelor of Science','Bachelor of Computer Applications','Bachelor of Arts','Bachelor of Commerce','Bachelor of Business Administration','Bachelor of Design','Master of Technology','Master of Engineering','Master of Science','Master of Computer Applications','Master of Business Administration','Postgraduate Diploma','Doctor of Philosophy','Other'];
const catalog=[
 [['Cloud fundamentals','Cloud computing','Azure'],'Microsoft Learn: Describe Cloud Concepts','https://learn.microsoft.com/en-us/training/paths/microsoft-azure-fundamentals-describe-cloud-concepts/','https://www.youtube.com/watch?v=tQp1YkB2Tgs','Map a simple application to compute, storage, and networking, and explain the shared responsibility model.'],
 [['Python'],'Harvard CS50: Introduction to Programming with Python','https://cs50.harvard.edu/python/','https://www.youtube.com/watch?v=OvKCESUCWII','Write a script that validates a small CSV and records the rejected rows.'],
 [['SQL'],'Harvard CS50: Introduction to Databases with SQL','https://cs50.harvard.edu/sql/','https://www.youtube.com/watch?v=ZA25WHO62ZA','Create two related tables and explain the results of a JOIN and a grouped query.'],
 [['Machine learning','Model evaluation','Model training'],'Google: Machine Learning Crash Course','https://developers.google.com/machine-learning/crash-course','https://www.youtube.com/watch?v=SAUeGtyLsrk','Train a baseline classifier; report a held-out confusion matrix and explain a precision–recall trade-off.'],
 [['Cybersecurity fundamentals','Security operations','Incident response'],'Cisco Networking Academy: Cybersecurity courses','https://www.netacad.com/','https://www.youtube.com/@Cisco','Write a defensive incident checklist for a suspected account compromise using fictional events.'],
 [['Networking'],'Cisco Networking Academy: Networking Basics','https://www.netacad.com/courses/networking-basics','https://www.youtube.com/watch?v=dlFyNDbzQwg','Draw a network diagram and explain how DNS, IP addressing, and HTTPS support a page load.'],
 [['Identity and access management','IAM'],'Microsoft Learn: Identity and access','https://learn.microsoft.com/en-us/training/paths/describe-capabilities-of-microsoft-identity-access/','https://www.youtube.com/@MicrosoftSecurity','Make a least-privilege access matrix for a fictional team.'],
 [['Linux'],'Linux Foundation: Introduction to Linux','https://training.linuxfoundation.org/training/introduction-to-linux/','https://www.youtube.com/@LinuxfoundationOrg','Create a local directory, set appropriate permissions, and document how you checked them.'],
 [['Git'],'GitHub Skills: Introduction to GitHub','https://github.com/skills/introduction-to-github','https://www.youtube.com/@GitHub','Make a branch, commit a small change, and document the pull request.'],
 [['HTML and CSS','HTML','CSS','JavaScript','Accessibility','API design'],'MDN: Learn web development','https://developer.mozilla.org/en-US/docs/Learn_web_development','https://www.youtube.com/@freecodecamp','Create a small accessible form or API client and document input validation.'],
 [['Containers'],'Docker: Get started','https://docs.docker.com/get-started/','https://www.youtube.com/@DockerInc','Package a small local app and document how to run it.'],
 [['Data visualisation','Statistics'],'Khan Academy: Statistics and probability','https://www.khanacademy.org/math/statistics-probability','https://www.youtube.com/@khanacademy','Chart a small dataset and explain one pattern and one limitation.'],
 [['Software testing'],'Microsoft: Playwright documentation','https://playwright.dev/docs/intro','https://www.youtube.com/@Playwrightdev','Write tests for one happy path and one invalid-input path in your own app.']
];
export function resourceFor(skill){
 const c=catalog.find(([keys])=>keys.some(k=>normalize(k)===normalize(skill)));
 return c?{title:c[1],url:c[2],video:c[3],videoLabel:c[3].includes('/watch?')?'Watch on YouTube':'Browse provider on YouTube',task:c[4]}:null;
}

const roleKey = title => normalize(title)
 .replace(/^(?:junior|senior|entry[ -]level|lead|jr\.?|sr\.?)\s+/, '')
 .replace(/\s+(?:intern|internship|trainee)$/, '')
 .replace(/^(front|back|full)[ -](end|stack) /, '$1$2 ');
const roleAliases = new Map([
 ['artificial intelligence engineer','ai engineer'], ['ai developer','ai engineer'], ['data science','data scientist'],
 ['ui/ux designer','ux designer'],['ui ux designer','ux designer'],['user experience designer','ux designer'],
 ['react.js developer','react developer'],['reactjs developer','react developer'],['web developer','frontend developer'],
 ['cloud computing','cloud computing engineer'], ['cloud engineering','cloud computing engineer'],
 ['cloud engineer','cloud computing engineer'], ['cybersecurity','cybersecurity analyst'],
 ['cyber security','cybersecurity analyst'], ['cyber security analyst','cybersecurity analyst'],
 ['machine learning engineer','machine learning'], ['ml engineer','machine learning'],
 ['software developer','software engineer'], ['frontend engineer','frontend developer'],
 ['backend engineer','backend developer'], ['fullstack engineer','fullstack developer']
]);
export function requirementsFor(title){
 const key=roleKey(title);
 return rolePresets.find(([name])=>roleKey(name)===(roleAliases.get(key)??key))?.[1]??'';
}

// Project prompts also cover paths without a curated course.
const projects=new Map([
 ['troubleshooting','Reproduce a failed page load in a local app. Record each check, the cause, and how you verified the fix.'],
 ['data pipelines','Import two small CSV files, remove duplicates, and report how many rows were kept or rejected. Run the import twice to check for duplicates.'],
 ['programming fundamentals','Write a weekly expense tracker that handles empty input, rejects invalid amounts, and reports a total. Include three sample runs.'],
 ['data structures','Build a first-in, first-out support queue. Show how adding, serving and cancelling tickets affects the order.'],
 ['java','Build a Java command-line library catalog with book lookup and checkout. Test a missing book and a duplicate checkout.'],
 ['react','Build a filterable project list with React. Include a clear button, keyboard controls and a useful empty state.'],
 ['user research','Write five open questions about choosing a course. Try them with a willing participant and summarize two observations without names.'],
 ['figma','Design a course card in Figma with auto layout. Show how it handles long titles at phone and desktop widths.'],
 ['prototyping','Link three screens into a clickable flow for saving a course. Include a way to undo the action and return to the start.'],
 ['usability testing','Ask a volunteer to find and save a course in a prototype. Record where they hesitated, improve one screen and repeat the task.']
]);
export function practiceFor(skill){
 return resourceFor(skill)?.task||projects.get(normalize(skill))||'Create a small project using this skill and document how you verified the result.';
}
