import {before, after, test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {zipSync, strToU8} from 'fflate';
import {serve} from '../serve.mjs';

let browser, server, url;
before(async () => {
  server = serve(0);
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({channel:'chrome'});
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function open(t, width = 1200) {
  const page = await browser.newPage({viewport:{width,height:800}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(8000);
  await page.goto(url);
  return page;
}

async function fits(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Page should fit the viewport');
}

async function openComparison(page) {
  if (await page.isVisible('#toggle')) await page.click('#toggle');
  await page.click('nav:visible [data-tab=jobCompare]');
}

async function profile(page) {
  await page.fill('[name=name]', 'Test learner');
  await page.selectOption('[name=degree]', 'Bachelor of Technology');
  await page.fill('[name=specialization]', 'Computing');
  await page.click('#short-profile-form .primary');
  await page.fill('[name=completed]', 'SQL');
  await page.click('#short-skills-form .primary');
  await page.click('[data-skip-resume]');
}

test('Mobile setup, practice, saved proof, course and job listing survive navigation', async t => {
  const page = await open(t, 360);
  await page.click('[data-wizard]');
  await page.fill('[name=title]', 'Data Analyst');
  await page.click('#target-form .primary');
  await profile(page);
  assert.equal(await page.innerText('.score'), '1 / 4');
  await fits(page);
  await page.click('[data-learn=Python]');
  await fits(page);
  await page.click('[data-mark-lesson]');
  await page.check('[data-review-check][value="1"]');
  await page.reload();
  assert.equal(await page.innerText('#review-progress'), '1 of 3 checks marked');
  await page.click('[data-mark-practice]');
  await page.fill('[name=artifact]', 'CSV cleaner');
  await page.click('#evidence-form .primary');
  assert.equal(await page.innerText('.score'), '2 / 4');
  await page.click('[data-proof=SQL]');
  assert.equal(await page.inputValue('#evidence-form [name=skill]'), 'SQL');
  await page.fill('[name=artifact]', 'Report query');
  await page.click('#evidence-form .primary');
  assert.match(await page.innerText('#view'), /2 with evidence/);
  await page.click('[data-tab=builder]');
  for (const [name,value] of Object.entries({title:'Chart class',teacher:'Mentor',skill:'Statistics',task:'Chart a trend',url:'https://example.org/class'})) {
    await page.fill('#course-form [name='+name+']', value);
  }
  await page.click('#course-form button');
  await page.reload();
  assert.equal(await page.getByRole('link',{name:'Open course'}).getAttribute('href'), 'https://example.org/class');
  assert.match(await page.innerText('#view'), /Chart class/);
  await fits(page);
  await page.click('nav [data-tab=match]');
  await page.click('[data-tab=builder]');
  for (const [name,value] of Object.entries({title:'Analyst',company:'Example',location:'Remote',requirements:'SQL, Git',url:'https://example.org/apply'})) {
    await page.fill('#role-form [name='+name+']', value);
  }
  await page.click('#role-form button');
  assert.equal(await page.innerText('.score'), '1 / 2');
  await page.click('[data-review]');
  assert.equal(await page.locator('a[href="https://example.org/apply"]').count(), 1);
  await page.locator('[data-role]').filter({hasText:'Data Analyst'}).click();
  assert.equal(await page.innerText('.score'), '2 / 4');
});

test('Custom targets retain the edited requirements on reload and back', async t => {
  const page = await open(t);
  await page.click('[data-tab=explore]');
  await page.click('[data-wizard="Cloud Computing Engineer"]');
  assert.match(await page.inputValue('[name=requirements]'), /Networking/);
  await page.fill('[name=title]', 'Custom job');
  assert.equal(await page.inputValue('[name=requirements]'), '');
  await page.fill('[name=requirements]', 'SQL, Statistics');
  await page.reload();
  await page.click('#target-form .primary');
  await page.click('[data-back-target]');
  assert.equal(await page.inputValue('[name=requirements]'), 'SQL, Statistics');
  await page.click('#target-form .primary');
  await profile(page);
  assert.equal(await page.innerText('.score'), '1 / 2');
});

test('Job suggestions refresh, respect edits and clear private text on exit', async t => {
  const page = await open(t, 320);
  await openComparison(page);
  await page.fill('[name=job]', 'Python and SQL');
  await page.click('[data-suggest-job]');
  await page.fill('[name=job]', 'Docker and Kubernetes');
  await page.click('[data-suggest-job]');
  assert.equal(await page.inputValue('[name=requirements]'), 'Docker\nKubernetes');
  await page.fill('[name=resumeText]', 'Docker project');
  await page.click('#job-compare-form .primary');
  assert.match(await page.innerText('#comparison-results'), /1 of 2/);
  await fits(page);
  await page.fill('[name=requirements]', 'My manual list');
  assert.equal(await page.locator('#comparison-results').count(), 0);
  await page.fill('[name=job]', 'Python');
  await page.click('[data-suggest-job]');
  assert.equal(await page.inputValue('[name=requirements]'), 'My manual list');
  await page.click('[data-tab=home]');
  await openComparison(page);
  assert.equal(await page.inputValue('[name=resumeText]'), '');
  assert.equal(await page.inputValue('[name=job]'), '');
});

test('Local file replacement, TXT, DOCX and PDF extraction, download and deletion', async t => {
  const page = await open(t);
  const fixture = await browser.newPage();
  await fixture.setContent('<p>Docker project</p>');
  const pdf = await fixture.pdf();
  await fixture.close();
  const docx = zipSync({
    '[Content_Types].xml': strToU8('<Types/>'),
    'word/document.xml': strToU8('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Docker project</w:t></w:r></w:p></w:body></w:document>')
  });
  await openComparison(page);
  await page.fill('[name=job]', 'Docker required');
  await page.click('[data-suggest-job]');
  for (const [ext,buffer] of Object.entries({txt:Buffer.from('Docker project'),docx:Buffer.from(docx),pdf})) {
    await page.click('[data-manage-from-job]');
    await page.setInputFiles('[name=resume]', {name:'sample.'+ext,mimeType:'application/octet-stream',buffer});
    await page.click('#resume-form .primary');
    await page.click('[data-read-resume]');
    await page.locator('#resume-read-status').filter({hasText:/loaded|paste/i}).waitFor({timeout:16000});
    assert.match(await page.inputValue('[name=resumeText]'), /Docker project/, ext+' '+await page.innerText('#resume-read-status'));
    assert.equal(await page.inputValue('[name=requirements]'), 'Docker');
  }
  await page.reload();
  await openComparison(page);
  await page.click('[data-manage-from-job]');
  const download = page.waitForEvent('download');
  await page.click('[data-get-resume]');
  assert.equal((await download).suggestedFilename(), 'sample.pdf');
  await page.click('[data-delete-resume]');
  await page.locator('[data-get-resume]').waitFor({state:'detached'});
  await page.click('[data-leave-resume]');
  assert.ok(await page.isDisabled('[data-read-resume]'));
});

test('An existing blank plan can accept suggestions without changing the saved profile', async t => {
  const page = await open(t);
  await page.evaluate(() => {
    localStorage.setItem('skillbridge-v2', JSON.stringify({
      profile:{name:'Existing learner',completedSkills:'Python'},
      role:'old',roles:[{id:'old',title:'Data Analyst',requirements:''}]
    }));
    localStorage.setItem('skillbridge-active-journey', JSON.stringify({tab:'match'}));
  });
  await page.reload();
  await page.click('[data-edit-requirements]');
  assert.match(await page.inputValue('[name=requirements]'), /Python/);
  await page.click('#requirements-form button.primary');
  assert.equal(await page.innerText('.score'), '1 / 4');
  await page.click('nav [data-tab=profile]');
  assert.equal(await page.inputValue('[name=name]'), 'Existing learner');
});

test('The illustrated cover, menu, sample plan and career shortcuts work on a phone', async t => {
  const page = await open(t, 375);
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => Array.from(document.images).every(img => img.naturalWidth > 0)));
  await fits(page);
  await page.click('#toggle');
  await page.click('[data-modal=guide]');
  assert.match(await page.innerText('dialog'), /How it works/);
  await page.keyboard.press('Escape');
  await page.click('[data-modal=sample]');
  assert.match(await page.innerText('dialog'), /Cloud Engineer/);
  await page.click('dialog form button');
  assert.equal(await page.isVisible('#resume-plan'), false);
  await page.click('[data-wizard="Data Analyst"]');
  assert.match(await page.inputValue('[name=requirements]'), /Python/);
  await page.click('#target-form .primary');
  await page.fill('[name=name]', 'Test learner');
  await page.selectOption('[name=degree]', 'Bachelor of Science');
  await page.fill('[name=specialization]', 'Statistics');
  await page.click('#short-profile-form .primary');
  await page.click('[data-skill=SQL]');
  await page.click('[data-skill=Python]');
  await page.click('[data-skill=SQL]');
  assert.equal(await page.inputValue('[name=completed]'), 'Python');
  await page.click('#short-skills-form .primary');
  await page.click('[data-skip-resume]');
  assert.equal(await page.innerText('.score'), '1 / 4');
  await page.click('.trail summary');
  assert.equal(await page.locator('.trail details li').count(),8);
  await page.click('.brand');
  await page.click('#resume-plan');
  assert.equal(await page.innerText('.score'), '1 / 4');
});

test('Touch and desktop navigation work before the image and fonts finish loading', async () => {
  for (const mobile of [true,false]) {
    const page = await browser.newPage({
      viewport: mobile ? {width:390,height:844} : {width:1440,height:900},
      isMobile:mobile, hasTouch:mobile, deviceScaleFactor:mobile ? 2 : 1
    });
    page.setDefaultTimeout(8000);
    const assets = [];
    let release;
    const gate = new Promise(resolve => { release=resolve; });
    await page.route('**/assets/**', async route => {
      assets.push(route.request().url());
      await gate;
      await route.continue();
    });
    try {
      await page.goto(url,{waitUntil:'domcontentloaded'});
      assert.equal(await page.locator('.scene').evaluate(img=>img.complete),false);
      const start = page.locator('#intro [data-wizard]');
      if(mobile) await start.tap();
      else await start.click();
      await page.waitForSelector('#target-form');
      await fits(page);
      release();
      await page.waitForLoadState('load');
      await page.evaluate(()=>document.fonts.ready);
      await page.click('#exit');
      await fits(page);
      assert.equal(assets.filter(path=>path.endsWith('.webp')).length,1);
      assert.ok(assets.length<=3, 'Only one illustration and two fonts should be needed');
      const startup = await page.evaluate(()=>performance.getEntriesByType('resource')
        .filter(r=>r.name.startsWith('http')).map(r=>r.name));
      assert.ok(startup.every(path=>path.includes('/assets/')), 'No extra scripts or document readers at startup');
    } finally {
      release();
      await page.close();
    }
  }
});
