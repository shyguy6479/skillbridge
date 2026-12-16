# SkillBridge

A hackathon web app that connects job requirements, skill evidence, and practice. The learner can add a role or use the fictional ML internship sample, inspect the evidence behind every matched requirement, and add a concrete artifact after practicing.

## Try it

1. Run `python3 -m http.server 8000 --directory dist`.
2. Open `http://localhost:8000`.
3. In the sample ML internship, choose **Find practice** under Model evaluation. Marking the lesson complete does not change the score. Entering an artifact under **Save evidence** raises skill coverage from 4/5 to 5/5.
4. Use **Publish** to enter a job description and a reviewed set of required skills, or to add a course. **Review application** only previews details; if an official HTTPS URL was entered, it offers to open it on explicit confirmation.

## Implementation and limits

- Framework-free HTML, CSS, and JavaScript modules; no model API keys or paid services.
- Rule-based matching, normalized skill aliases, and duplicate-resistant requirement scoring. A coverage percentage is not an eligibility decision or a hiring probability.
- Profiles, role input, and practice are stored in the current browser. Sample listings and profile evidence are fictional. There is no automatic job feed, account syncing, payment processing, or application submission.
- Tests: `node --test`. Vercel serves the static `dist` directory without a build.
