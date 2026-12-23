// scripts/test-align.mjs
// Determinism smoke test for the offline aligner. No framework, no network.
// Usage: npm run test:align

import assert from 'node:assert/strict';
import { parseJobPosting, alignResumeJson, verifyAlignedResume, trimBullet, parseResumeText, buildCoverLetterFromTemplate, buildKeywordModel, mergePageText } from '../resume-align.js';
import { parseResumeText as parseLocal, normalizeResumeProfile, splitContactParts, buildContactString, estimateResumePages } from '../resume-parse.js';
import { CURATED_ALIASES } from '../skill-lexicon.js';
import { expandLexicon } from '../skill-lexicon.js';
import { SKILL_LEXICON_BASE } from '../libs/skills-lexicon.js';

const lexicon = {
    terms: [
        { name: 'React', aliases: ['react.js', 'reactjs'], hot: true },
        { name: 'TypeScript', aliases: ['ts'], hot: true },
        { name: 'Kubernetes', aliases: ['k8s'], hot: true },
        { name: 'PostgreSQL', aliases: ['postgres'], hot: false },
        { name: 'Node.js', aliases: ['node', 'nodejs'], hot: true },
    ],
};

const jobText = [
    'Senior Frontend Engineer',
    'Acme Corp | Remote',
    'Requirements:',
    '- 5+ years building React and TypeScript applications',
    '- Experience with Kubernetes and PostgreSQL',
    '- Strong communication skills',
    'Preferred:',
    '- Node.js and GraphQL experience',
].join('\n');

const profile = {
    name: 'Jordan Lee',
    subtitle: 'Engineer',
    position: 'Engineer',
    location: 'Austin, TX',
    company: '',
    contact: 'jordan@example.com | Austin, TX',
    summary: '',
    skills: ['React', 'Node.js', 'Communication'],
    experience: [
        {
            title: 'Senior Engineer',
            company: 'Beta Inc',
            period: '2020 - Present',
            points: [
                'Worked on the design system and helped with accessibility.',
                'Cut checkout p95 latency 42% by profiling the React render path.',
                'Responsible for managing a team of 4 engineers.',
                'Built internal tooling that 12 engineers used weekly.',
            ],
        },
    ],
    projects: [],
    education: [],
    certifications: [],
};

const jd = parseJobPosting({ title: 'Senior Frontend Engineer | Acme Corp', text: jobText });
assert.equal(jd.title, 'Senior Frontend Engineer', 'JD title');
assert.match(jd.title, /Frontend/);

const first = alignResumeJson(profile, jd, { lexicon, styleConfig: { layout: 'pocketresume' } });
const second = alignResumeJson(profile, jd, { lexicon, styleConfig: { layout: 'pocketresume' } });
assert.deepEqual(first.resume, second.resume, 'aligner is deterministic');
assert.deepEqual(first.report, second.report, 'report is deterministic');

assert.equal(first.resume.position, 'Senior Frontend Engineer', 'position comes from JD');
assert.equal(first.resume.skills[0], 'React', 'JD-relevant skill ranked first');
assert.ok(first.resume.experience[0].points.length <= 3, 'bullet count capped');
assert.match(first.resume.experience[0].points[0], /42%/, 'metric bullet ranked first');
assert.ok(!first.resume.experience[0].points.some((point) => /^Responsible for/i.test(point)), 'banned opener fixed');

const numbers = new Set((JSON.stringify(profile).match(/\d[\d,.]*/g) || []).map((value) => value.replace(/,/g, '')));
for (const point of first.resume.experience[0].points) {
    for (const value of point.match(/\d[\d,.]*/g) || []) {
        assert.ok(numbers.has(value.replace(/,/g, '')), `no invented number: ${value}`);
    }
}

const parsed = parseResumeText([
    'Jordan Lee',
    'Senior Engineer',
    'jordan@example.com | 555-123-4567 | Austin, TX',
    'SUMMARY',
    'Engineer with 8 years building web products.',
    'SKILLS',
    'React, TypeScript, Node.js',
    'EXPERIENCE',
    'Senior Engineer, Beta Inc',
    'Jan 2020 - Present',
    '- Cut checkout latency 42% with React profiling.',
    'EDUCATION',
    'B.S. Computer Science',
    'State University',
].join('\n'));
assert.equal(parsed.name, 'Jordan Lee');
assert.equal(parsed.skills.length, 3);
assert.equal(parsed.experience.length, 1);
assert.match(parsed.experience[0].points[0], /42%/);

const twoJobs = parseResumeText([
    'Maya Chen',
    'EXPERIENCE',
    'Senior Engineer, Acme',
    '2022 - Present',
    '- Cut latency 41% with caching.',
    'Engineer, Beta',
    '2019 - 2022',
    '- Shipped the dashboard.',
    'EDUCATION',
    'B.S. Computer Science',
    'State University',
].join('\n'));
assert.equal(twoJobs.experience.length, 2, 'raw parser keeps entries separate');
assert.equal(twoJobs.experience[1].company, 'Beta');
assert.match(twoJobs.experience[0].points[0], /41%/);
assert.equal(twoJobs.experience[1].points[0], 'Shipped the dashboard.');
assert.equal(parsed.parseQuality, 'high');
assert.equal(parsed.location, 'Austin, TX', 'contact line location split out');

const letter = buildCoverLetterFromTemplate(
    { greeting: 'Dear {{recipient}},', body: 'I am applying for the {{role}} role at {{company}}.\n\nI build web products.\n\nThank you.', signOff: 'Best,' },
    { company: 'Acme Corp', role: 'Frontend Engineer', recipientName: 'Dana' }
);
assert.equal(letter.greeting, 'Dear Dana,');
assert.match(letter.opening_paragraph, /Frontend Engineer role at Acme Corp/);
assert.equal(letter.body_paragraphs.length, 1);
const anonymous = buildCoverLetterFromTemplate({ greeting: 'Dear {{recipient}},', body: 'Hello.' }, {});
assert.equal(anonymous.greeting, 'Dear Hiring Manager,');
assert.ok(CURATED_ALIASES.k8s === 'Kubernetes');


const local = parseLocal([
    'JANE DOE',
    'Senior Software Engineer',
    'jane@example.com | (555) 123-4567 | Austin, TX | linkedin.com/in/jane | github.com/jane',
    'SKILLS',
    'Languages: TypeScript, Python',
    'EXPERIENCE',
    'Senior Engineer at Acme Corp',
    'Jan 2020 - Present',
    '- Cut p95 latency 42%.',
    'Software Engineer | Beta Inc',
    '2017 - 2019',
    '- Built internal tooling.',
    'EDUCATION',
    'B.S. Computer Science, State University',
    '2013 - 2017',
].join('\n'));
assert.equal(local.location, 'Austin, TX', 'local parser splits location');
assert.equal(local.links.length, 2, 'local parser extracts links');
assert.equal(local.experience.length, 2, 'local parser keeps entries separate');
assert.equal(local.experience[0].company, 'Acme Corp');
assert.equal(local.experience[1].company, 'Beta Inc');
assert.equal(local.skillGroups.length, 1);
assert.ok(local.skills.includes('TypeScript'));
assert.equal(local.education[0].school, 'State University');
assert.equal(local.education[0].year, '2017');

const normalized = normalizeResumeProfile({ name: '  Jane Doe ', points: ['x'], experience: [{ title: 'Eng', company: 'Acme', points: ['A', ' ', 'B'] }], skills: 'React, Node' });
assert.equal(normalized.name, 'Jane Doe');
assert.deepEqual(normalized.experience[0].points, ['A', 'B']);
assert.deepEqual(normalized.skills, ['React', 'Node']);

const parts = splitContactParts({ email: 'a@b.com', phone: '555', location: 'Austin, TX', links: [{ url: 'https://github.com/a' }] });
assert.equal(parts.email, 'a@b.com');
assert.match(buildContactString(parts), /Austin, TX/);

const bundled = expandLexicon(SKILL_LEXICON_BASE);
assert.ok(bundled.terms.length > 5000, 'bundled lexicon loaded');
for (const name of ['SQL', 'Jira', 'Agile', 'Scrum', 'Salesforce', 'HIPAA', 'Kubernetes', 'TypeScript', '.NET']) {
    assert.ok(bundled.terms.some((term) => term.name === name), `bundled lexicon has ${name}`);
}

const skillProfile = {
    name: 'Dana Ruiz',
    position: 'Data Engineer',
    contact: '',
    summary: 'Data engineer running k8s and typescript pipelines.',
    skills: ['Python', 'Apache Spark', 'React', 'React.js', 'javascript', 'JAVASCRIPT'],
    experience: [{
        title: 'Data Engineer',
        company: 'Beta',
        period: '2020 - Present',
        points: ['Built dbt models in Snowflake and wrote SQL for reporting.'],
    }],
    projects: [],
    education: [],
    certifications: [],
};

const skillJd = parseJobPosting({
    title: 'Data Engineer',
    text: [
        'Data Engineer',
        'About us: we ship data products.',
        'Skills:',
        'SQL, Jira, Agile, dbt, Snowflake, Spark, Kubernetes, TypeScript',
        'Responsibilities:',
        '- Build pipelines with Airflow',
    ].join('\n'),
});
const skillRun = alignResumeJson(skillProfile, skillJd, { lexicon: bundled, styleConfig: { layout: 'pocketresume' } });
const skillKeys = skillRun.resume.skills.map((skill) => skill.toLowerCase());
assert.equal(new Set(skillKeys).size, skillKeys.length, 'skills list has no duplicates');
assert.equal(skillKeys.filter((key) => key === 'react' || key === 'react.js').length, 1, 'React aliases merged');
assert.equal(skillKeys.filter((key) => key === 'javascript').length, 1, 'JavaScript case duplicates merged');
assert.ok(skillRun.resume.skills.includes('Kubernetes'), 'alias match (k8s -> Kubernetes) survives verification');
assert.ok(skillRun.resume.skills.includes('SQL'), 'JD skills-section entry added from master evidence');
assert.ok(skillRun.resume.skills.includes('Jira') === false, 'unevidenced JD skill not invented');
assert.equal(skillKeys.filter((key) => key.includes('spark')).length, 1, 'Apache Spark not duplicated by Spark');

const noFalsePositive = alignResumeJson(
    { ...skillProfile, skills: [], summary: '', experience: [{ title: 'Eng', company: 'X', period: '2020', points: ['Migrated workloads to Google Cloud.'] }] },
    parseJobPosting({ title: 'Backend Engineer', text: 'Requirements:\n- Go and Rust' }),
    { lexicon: bundled, styleConfig: { layout: 'pocketresume' } },
);
assert.ok(!noFalsePositive.resume.skills.includes('Go'), 'Google must not imply the Go skill');

const unverifiedRun = alignResumeJson(
    skillProfile,
    skillJd,
    { lexicon: bundled, styleConfig: { layout: 'pocketresume' }, allowUnverifiedSkills: true },
);
assert.ok(unverifiedRun.resume.skills.includes('Jira'), 'allowUnverifiedSkills adds unevidenced JD skills');
assert.ok(unverifiedRun.report.skillsAddedUnverified.includes('Jira'), 'unverified additions are reported distinctly');
assert.ok(!(unverifiedRun.alignmentWarnings || []).some((w) => w.startsWith('skill:Jira')), 'verifier does not drop unverified additions');
const stillNoInvention = alignResumeJson(skillProfile, skillJd, { lexicon: bundled, styleConfig: { layout: 'pocketresume' } });
assert.ok(stillNoInvention.resume.skills.includes('Jira') === false, 'default stays evidence-gated');

const homonymJd = parseJobPosting({
    title: 'Sales Engineer',
    text: [
        'Sales Engineer',
        'Responsibilities:',
        '- Reduce ticket backlog and lean on data to prioritize work',
        '- Sketch out new processes and help the team excel at demos',
        '- Analyze response times and report on them',
        'Requirements:',
        '- 3+ years of experience',
        '- Strong communication skills',
    ].join('\n'),
});
const homonymProfile = {
    ...skillProfile,
    skills: ['Communication'],
    summary: '',
    experience: [{
        title: 'Sales Engineer',
        company: 'Beta',
        period: '2020 - Present',
        points: ['Reduce backlog 42% and lean on data to prioritize work.'],
    }],
};
for (const allowUnverifiedSkills of [true, false]) {
    const homonymRun = alignResumeJson(homonymProfile, homonymJd, {
        lexicon: bundled,
        styleConfig: { layout: 'pocketresume' },
        allowUnverifiedSkills,
    });
    const homonymKeys = homonymRun.resume.skills.map((skill) => skill.toLowerCase());
    for (const banned of ['reduce', 'lean manufacturing', 'sketch', 'microsoft excel', 'analyze']) {
        assert.ok(!homonymKeys.includes(banned), `homonym stays out of skills (${banned}, unverified=${allowUnverifiedSkills})`);
    }
}

const homonymSkillRun = alignResumeJson(
    { ...skillProfile, skills: [], summary: '' },
    parseJobPosting({
        title: 'Data Engineer',
        text: ['Data Engineer', 'Skills:', 'REDUCE, Lean Six Sigma, Sketch'].join('\n'),
    }),
    { lexicon: bundled, styleConfig: { layout: 'pocketresume' }, allowUnverifiedSkills: true },
);
const homonymSkillKeys = homonymSkillRun.resume.skills.map((skill) => skill.toLowerCase());
assert.ok(homonymSkillKeys.includes('reduce'), 'all-caps REDUCE still matches');
assert.ok(homonymSkillKeys.includes('lean manufacturing'), 'Lean Six Sigma still matches');
assert.ok(homonymSkillKeys.includes('sketch'), 'Sketch in a skills list still matches');

const groupedRun = alignResumeJson(
    {
        ...skillProfile,
        skills: ['TypeScript', 'Python', 'Docker'],
        skillGroups: [{ label: 'Languages', items: ['TypeScript', 'Python', 'typescript'] }, { label: 'Tools', items: ['Docker'] }],
        experience: [{ title: 'Eng', company: 'X', period: '2020', points: ['Ran Kubernetes clusters and wrote SQL.'] }],
    },
    parseJobPosting({ title: 'Data Engineer', text: 'Data Engineer\nSkills:\nSQL, Kubernetes, Airflow' }),
    { lexicon: bundled, styleConfig: { layout: 'deedy' } },
);
const groupedItems = groupedRun.resume.skillGroups.flatMap((group) => group.items);
assert.equal(groupedItems.filter((item) => item.toLowerCase() === 'typescript').length, 1, 'skill groups deduped');
assert.ok(groupedItems.includes('Kubernetes') && groupedItems.includes('SQL'), 'JD skills appear in skill groups');
assert.deepEqual(
    [...groupedItems].sort(),
    [...groupedRun.resume.skills].sort(),
    'skill groups and flat skills stay in sync',
);

const atbJd = parseJobPosting({
    title: 'Software Developer | ATB Financial',
    text: [
        'At ATB, we exist to make it possible for our clients, team members and communities.',
        'We love microservices and, while we mostly use React, Node.js, Python, TypeScript, Java on Google Cloud Platform, Linux and Kubernetes, new services can be built using whatever tools make sense.',
        'Skills, experience & requirements',
        'Accreditations:',
        "Bachelor's degree in computer science, engineering or equivalent",
        'Working knowledge in one or more general purpose programming languages including but not limited to: React,  Java Springboot, C/C++, C#, Objective C, Python, JavaScript, etc.',
        'Core Technical Skills:',
        'Web services / web app development -  front-end programming ( (React, HTML, CSS, JS, Java, Python, NodeJS)',
        'Updates progress daily through the tracking tool (Jira) or Kanban board',
        'Utilize SCRUM and Agile methodologies to complete tasks and accomplish workflows',
    ].join('\n'),
});
const atbModel = buildKeywordModel(atbJd, bundled);
const atbSkills = atbModel.terms.filter((term) => term.skill).map((term) => term.name);
for (const name of ['Java', 'Spring Boot', 'C++', 'C#', 'React', 'Node.js', 'Python', 'TypeScript', 'Linux', 'Kubernetes', 'Google Cloud Platform', 'HTML', 'CSS', 'Jira', 'Kanban', 'Scrum', 'Agile', 'Microservices']) {
    assert.ok(atbSkills.includes(name), `ATB JD detects ${name}`);
}
assert.ok(!atbSkills.includes('Programming'), 'generic "Programming" is not a skill');
assert.ok(atbModel.required.length > 0, 'ATB skills heading opens a requirements zone');
assert.equal(atbJd.location, '', 'tech words in a sentence are not a location');

const atbRun = alignResumeJson(    {
        name: 'Jordan Lee',
        position: 'Developer',
        contact: '',
        summary: '',
        skills: ['JavaScript', 'React', 'Node.js'],
        experience: [{ title: 'Developer', company: 'X', period: '2020 - Present', points: ['Built React and Node.js services on Kubernetes and wrote Java.'] }],
        projects: [],
        education: [],
        certifications: [],
    },
    atbJd,
    { lexicon: bundled, styleConfig: { layout: 'pocketresume' } },
);
assert.ok(atbRun.report.score > 0, 'ATB JD produces a non-zero match score');
assert.ok(atbRun.report.jdSkillCount > 10, 'ATB JD yields many skill keywords');
assert.deepEqual(atbRun.report.jdWarnings, [], 'ATB JD has no scrape warnings');
assert.ok(atbRun.resume.skills.includes('Java'), 'Java pulled into the skills list from master evidence');

const fullPosting = 'At ATB we use React and Kubernetes.';
assert.equal(mergePageText(fullPosting, fullPosting), fullPosting, 'description not duplicated when the page already renders it');
const longDescription = [
    'Skills, experience & requirements',
    'React, Node.js, Python, TypeScript, Kubernetes, Linux, Spring Boot, Django, Ruby, Agile, Scrum, Kanban.',
    'We build microservices on Google Cloud Platform with Terraform, Docker, SQL, PostgreSQL, Redis, Kafka, Spark, Airflow, dbt, Snowflake, Tableau, Power BI, GraphQL, REST APIs, CI/CD, Git, GitHub, Jenkins, Ansible, Jira, Confluence, Figma, Sass, Tailwind CSS, Next.js, Vue.js, Angular, Rust, Go, Kotlin, Swift, Scala, MATLAB, .NET, C#, C++.',
].join('\n');
assert.equal(mergePageText('Skip to main content\nJobs', longDescription), longDescription, 'a substantial JSON-LD description replaces page chrome');
assert.equal(mergePageText('Skip to main content\nJobs', 'Brief'), 'Skip to main content\nJobs\nBrief', 'a short description is appended');
assert.ok(mergePageText('', longDescription).includes('\n'), 'description keeps its line breaks');
assert.equal(mergePageText('', 'Description only'), 'Description only');
assert.equal(mergePageText('Body only', ''), 'Body only');

const fitBullet = (n) => `Delivered outcome ${n} by rebuilding the reconciliation service, cutting manual effort across four teams and saving 18 percent of processing time.`;
const fitProfile = (jobs, bullets) => ({
    name: 'Alexandra M. Whitfield',
    subtitle: 'Senior Data Scientist',
    email: 'alex@example.com',
    summary: 'Data scientist with nine years of experience building production machine learning systems for insurance and logistics.',
    skills: ['Python', 'SQL', 'PyTorch', 'Airflow', 'dbt', 'Snowflake', 'AWS'],
    experience: Array.from({ length: jobs }, (_, index) => ({
        title: `Job Title ${index + 1}`,
        company: `Company ${index + 1}`,
        period: '2019 - 2021',
        points: Array.from({ length: bullets }, (_, point) => fitBullet(point + 1))
    })),
    education: [{ degree: 'MSc, Statistics', school: 'University of Toronto', year: '2015' }]
});
assert.ok(estimateResumePages(fitProfile(2, 2)) < 1, 'a short resume fits one page');
assert.ok(estimateResumePages(fitProfile(6, 4)) > 1, 'a long resume estimates more than one page');
assert.equal(typeof estimateResumePages({}), 'number', 'the estimator always returns a number');

{
    const phraseJd = parseJobPosting({
        title: 'Platform Engineer',
        text: [
            'Requirements:',
            '- Build distributed systems for payments',
            '- Operate distributed systems in production',
            '- Work on our design systems library',
            '- Strong React skills',
        ].join('\n'),
    });
    const phraseModel = buildKeywordModel(phraseJd, lexicon);
    assert.ok(phraseModel.terms.some((term) => term.name === 'distributed systems' && term.weight >= 1.5), 'repeated JD phrases become weighted terms');
    assert.ok(!phraseModel.terms.some((term) => term.name === 'work on'), 'verb-led phrases are skipped');
}

{
    const elasticProfile = {
        name: 'Elastic Candidate',
        position: 'Engineer',
        skills: ['React', 'Kubernetes', 'PostgreSQL', 'GraphQL'],
        summary: '',
        experience: [
            {
                title: 'Senior Engineer',
                company: 'Recent Co',
                period: '2022 - Present',
                points: [
                    'Built React dashboards for Kubernetes and PostgreSQL teams.',
                    'Ran GraphQL gateways serving PostgreSQL and React clients.',
                    'Automated TypeScript builds with Kubernetes deploys.',
                    'Mentored two engineers on code review and testing standards.',
                ],
            },
            {
                title: 'Engineer',
                company: 'Older Co',
                period: '2019 - 2022',
                points: [
                    'Maintained internal tools used by the finance team.',
                    'Wrote documentation for the support team.',
                    'Partnered with design on weekly release notes.',
                    'Attended standups and grooming sessions.',
                ],
            },
        ],
        projects: [],
        education: [],
        certifications: [],
    };
    const elasticJd = parseJobPosting({
        title: 'Senior Engineer',
        text: [
            'Requirements:',
            '- React, Kubernetes, PostgreSQL and GraphQL experience',
            '- TypeScript',
            'Preferred:',
            '- Mentoring',
        ].join('\n'),
    });
    const elasticRun = alignResumeJson(elasticProfile, elasticJd, { lexicon, styleConfig: { layout: 'pocketresume' } });
    const recentPoints = elasticRun.resume.experience[0].points;
    const olderPoints = elasticRun.resume.experience[1].points;
    assert.ok(recentPoints.length > 3, 'a relevant role can take more than the default bullet cap');
    assert.ok(olderPoints.length >= 1 && olderPoints.length < 3, 'a low-relevance role gives up bullets to a relevant one');
    assert.ok(recentPoints.length + olderPoints.length <= 6, 'the total bullet budget stays at the old per-role cap');
    assert.match(recentPoints[0], /React|Kubernetes|PostgreSQL|GraphQL/, 'the most JD-relevant bullet leads');
}

{
    const graphProfile = {
        name: 'Coverage Candidate',
        position: 'Engineer',
        skills: ['React', 'GraphQL'],
        summary: '',
        experience: [{
            title: 'Engineer',
            company: 'Co',
            period: '2020 - Present',
            points: [
                'Built React interfaces for customers and shipped weekly releases.',
                'Built React components for customers and shipped weekly releases.',
                'Built GraphQL services for customers and shipped weekly releases.',
                'Built React tooling for customers and shipped weekly releases.',
            ],
        }],
        projects: [],
        education: [],
        certifications: [],
    };
    const graphJd = parseJobPosting({ title: 'Engineer', text: 'Requirements:\n- React\n- GraphQL' });
    const graphRun = alignResumeJson(graphProfile, graphJd, { lexicon, styleConfig: { layout: 'pocketresume' } });
    const kept = graphRun.resume.experience[0].points;
    assert.equal(kept.length, 3, 'the single role stays at the default budget');
    assert.ok(kept.some((point) => /React/.test(point)), 'the primary JD term is kept');
    assert.ok(kept.some((point) => /GraphQL/.test(point)), 'coverage picks the bullet for the second JD term');
}

{
    const aliasProfile = {
        name: 'Alias Candidate',
        position: 'Engineer',
        skills: ['Kubernetes', 'PostgreSQL'],
        summary: '',
        experience: [{
            title: 'Engineer',
            company: 'Co',
            period: '2020 - Present',
            points: [
                'Ran postgres clusters on k8s for payments.',
                'Deployed node services and wrote ts tests for the platform.',
            ],
        }],
        projects: [],
        education: [],
        certifications: [],
    };
    const aliasJd = parseJobPosting({
        title: 'Engineer',
        text: 'Requirements:\n- Kubernetes\n- PostgreSQL\n- Node.js\n- TypeScript',
    });
    const aliasRun = alignResumeJson(aliasProfile, aliasJd, { lexicon, styleConfig: { layout: 'pocketresume' } });
    const aliasPoints = aliasRun.resume.experience[0].points;
    const joined = aliasPoints.join('\n');
    assert.match(joined, /PostgreSQL/, 'alias postgres is aligned to the JD spelling');
    assert.match(joined, /Kubernetes/, 'alias k8s is aligned to the JD spelling');
    assert.ok(aliasRun.report.termsAligned.includes('PostgreSQL') && aliasRun.report.termsAligned.includes('Kubernetes'), 'aligned terms are reported');
    assert.match(joined, /node services/, 'common-word alias node is not rewritten');
    assert.ok(!/Node\.js/.test(joined), 'guarded alias never rewrites');
}

{
    const traceSource = {
        name: 'Trace Candidate',
        skills: ['React'],
        experience: [{ title: 'Engineer', company: 'Co', period: '2020', points: ['Built React apps.'] }],
        projects: [],
    };
    const traceAligned = JSON.parse(JSON.stringify(traceSource));
    traceAligned.experience[0].points = ['Rebuilt the entire payment platform with React.'];
    const traceResult = verifyAlignedResume(traceSource, traceAligned, { layout: 'pocketresume' }, lexicon);
    assert.deepEqual(traceResult.resume.experience[0].points, ['Built React apps.'], 'an invented bullet is reverted even without new numbers');
    assert.ok(traceResult.issues.includes('experience[0]'), 'the invented bullet is reported');
}

{
    const emphasisProfile = {
        name: 'Emphasis Candidate',
        position: 'Engineer',
        skills: ['Kubernetes', 'PostgreSQL', 'React'],
        summary: 'Engineer running Kubernetes clusters and PostgreSQL databases.',
        experience: [{
            title: 'Engineer',
            company: 'Co',
            period: '2020 - Present',
            points: ['Deployed Kubernetes workloads and tuned PostgreSQL queries for React apps.'],
        }],
        projects: [],
        education: [],
        certifications: [],
    };
    const emphasisJd = parseJobPosting({
        title: 'Engineer',
        text: 'Requirements:\n- Kubernetes\n- PostgreSQL\n- React\n- GraphQL',
    });
    const emphasisRun = alignResumeJson(emphasisProfile, emphasisJd, { lexicon, styleConfig: { layout: 'pocketresume' } });
    assert.ok(emphasisRun.resume.emphasis.includes('Kubernetes'), 'a JD skill in the bullets is marked for emphasis');
    assert.ok(emphasisRun.resume.emphasis.includes('PostgreSQL'), 'emphasis covers summary and bullets');
    assert.ok(!emphasisRun.resume.emphasis.includes('GraphQL'), 'a JD skill absent from the resume is never emphasized');
    assert.equal(emphasisRun.report.emphasisCount, emphasisRun.resume.emphasis.length, 'emphasis count is reported');
}

{
    const longMetric = 'Built, deployed, and maintain an AI-powered Chrome extension (JavaScript, OCR) across 11 stores, reducing a nightly FMC barcode lookup process from 4–6 hours to under 10 minutes (95% reduction).';
    const kept = trimBullet(longMetric, 120);
    assert.equal(kept.text, longMetric, 'a bullet whose metrics cannot survive a clean clause trim is left whole');
    assert.equal(kept.trimmed, false, 'untrimmed metric bullets are not reported as trimmed');

    const longPlain = 'Built internal tooling for the support team across several regional offices, maintaining weekly release notes and onboarding docs for stakeholders.';
    const cutPlain = trimBullet(longPlain, 100);
    assert.ok(cutPlain.trimmed, 'a long bullet trims at a clause boundary');
    assert.ok(cutPlain.text.length < longPlain.length && longPlain.startsWith(cutPlain.text.replace(/\.$/, '')), 'trimmed text is a clean prefix, not a mid-phrase cut');
}

console.log('align tests passed');