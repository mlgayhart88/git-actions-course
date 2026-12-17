const core = require('@actions/core');

async function run90 {
    try {
        const prTitle = core.getInput('pr-titile');
        if (prTitle.startsWith('feat')) {
            core.info('PR is a feature');
        } else {
          core.setFailed('PR is not a feature');
        }

    } catch(e) {
        core.setFailed(e.message);
    }
}