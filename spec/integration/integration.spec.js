'use strict';

const services = require('../helpers/services');

const LONG_TIMEOUT = 30000;
// Deploying and invoking a Lambda can include pulling its runtime image
const LAMBDA_TIMEOUT = 180000;
const AWS = require('aws-sdk');
const fs = require('fs');
const path = require('path');

// Set the region and endpoint in the config for LocalStack
AWS.config.update({
  region: 'us-east-1',
  endpoint: 'http://127.0.0.1:4566',
});
AWS.config.credentials = new AWS.Credentials({
  accessKeyId: 'test',
  secretAccessKey: 'test',
});

const ssm = new AWS.SSM();

const params = {
  Name: '/dev/lambda/common/LAMBDA_STAGE',
  Type: 'String',
  Value: 'my-value',
  Overwrite: true,
};

describe('LocalstackPlugin', () => {
  beforeEach(async () => {
    await ssm.putParameter(params).promise();
    this.service = services.createService({});
  });

  afterEach(() => {
    services.removeService(this.service);
  });

  it(
    'should deploy a stack',
    () => {
      services.deployService(this.service);
    },
    LONG_TIMEOUT,
  );
});

// Regression test for #278: python3.13 functions deploy and run on LocalStack
describe('LocalstackPlugin with the python3.13 runtime', () => {
  const lambda = new AWS.Lambda();
  let service;

  beforeEach(() => {
    service = services.createService({
      service: 'python313-runtime',
      provider: {
        name: 'aws',
        runtime: 'python3.13',
        lambdaHashingVersion: '20201221',
      },
    });
    fs.writeFileSync(
      path.join(service, 'handler.py'),
      'import platform\n\n' +
        'def hello(event, context):\n' +
        '    return {"python": platform.python_version()}\n',
    );
  });

  afterEach(() => {
    services.removeService(service);
  });

  it(
    'should deploy and invoke a python3.13 function',
    async () => {
      services.deployService(service);

      const result = await lambda
        .invoke({ FunctionName: 'python313-runtime-dev-hello' })
        .promise();

      expect(result.FunctionError).toBeUndefined();
      expect(JSON.parse(result.Payload).python).toMatch(/^3\.13\./);
    },
    LAMBDA_TIMEOUT,
  );
});
