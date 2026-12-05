'use strict';
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const expect = require('chai').expect;

const config = yaml.load(
  fs.readFileSync(
    path.join(__dirname, '../../.github/dependabot.yml'),
    'utf8',
  ),
);

// The plugin is tested against Serverless Framework 2.x (pinned to 2.72.3),
// so Dependabot must not propose serverless updates (see #321).
describe('Dependabot config', () => {
  const npm = config.updates.find(
    (u) => u['package-ecosystem'] === 'npm' && u.directory === '/',
  );

  it('should ignore all serverless updates', () => {
    expect(npm.ignore).to.deep.include({ 'dependency-name': 'serverless' });
  });

  it('should keep npm version updates off', () => {
    expect(npm['open-pull-requests-limit']).to.equal(0);
  });
});
