const core = require('@actions/core');
const { exec, getExecOutput } = require('@actions/exec');
const github = require('@actions/github');

const setupGit= async () => {
    await exec('git config --global user.name "gh-automation"');
    await exec('git config --global user.email "gh-automation@email.com"');    
};

const validateBranchName = ({ branchName }) => /^[a-zA-Z0-9_\-\.\/]+$/.test(branchName);
const validateDirectoryName = ({ dirName }) => /^[a-zA-Z0-9_\-\.\/]+$/.test(dirName);

const setupLogger = ({ debug, prefix } = { debug: false, prefix: '' }) => ({
    debug: (message) => {
        if (debug) {
            core.info(`DEBUG ${prefix}${prefix ? ' : ' : ''}${message}`);
        }
    },
    info:(message) => {
        core.info(`${prefix}${prefix ? ' : ' : ''}${message}`);        
    },
    error: (message) => {
        core.error(`${prefix}${prefix ? ' : ' : ''}${message}`);
    }
});

async function run() {
    const baseBranch = core.getInput('base-branch', { required: true });
    const headBranch = core.getInput('head-branch', { required: true });
    const ghToken = core.getInput('gh-token', { required: true });
    const workingDir = core.getInput('working-directory', { required: true });
    const debug = core.getBooleanInput('debug');
    const logger = setupLogger({ debug, prefix: '[js-dependency-update]'});

    const commonExecOpts = {
        cwd: workingDir
    };
    core.setSecret(ghToken);

    logger.debug('Validating inputs - base-branch, head-branch, working directory');

    if (!validateBranchName({ branchName: baseBranch })) {
        core.setFailed('Invalid base branch name. Branch names should not include spaces or special characters')
        return;
    }

    if (!validateBranchName({ branchName: headBranch })) {
        core.setFailed('Invalid head branch name. Branch names should not include spaces or special characters')
        return;
    }

    if (!validateDirectoryName({ dirName: workingDir })) {
        core.setFailed('Invalid working directory name. Directory names should not include spaces or special characters')
        return;
    }

    logger.debug(`Base branch is ${baseBranch}`);
    logger.debug(`Head branch is ${headBranch}`);
    logger.debug(`Working dir is ${workingDir}`);

    logger.debug('Checking for package updates');

    await exec('npm update', [], {
        ...commonExecOpts,
    });

    const gitStatus = await getExecOutput('git status -s package*.json', [], {
        ...commonExecOpts,
    });

    let updatesAvailable = false;

    if (gitStatus.stdout.length > 0) {
        updatesAvailable = true;

        logger.debug('There are updates available!');
        logger.debug('Setting up git');
        await setupGit();

        logger.debug('Committing and pushing package*.json changes');
        await exec(`git checkout -b ${headBranch}`, [], {
            ...commonExecOpts,
        });
        await exec('git add package.json package-lock.json', [], {
            ...commonExecOpts,
        });
        await exec('git commit -m "chore: update dependencies"', [], {
            ...commonExecOpts,
        });
        await exec(`git push -u origin ${headBranch} --force`, [], {
            ...commonExecOpts,
        });

        logger.debug('Fetching octokit API');

        const octokit = github.getOctokit(ghToken);

        try {
        logger.debug('Creating PR using head branch ${headBranch}');                    

        await octokit.rest.pulls.create({
            owner: github.context.repo.owner,
            repo: github.context.repo.repo,
            title: 'Update NPM dependencies',
            body: 'This pull request updates NPM packages',
            base: baseBranch,
            head: headBranch
        });
        } catch (e) {
            logger.error(
                'Something went wrong while creating the PR. Check logs below.'
            );
            core.setFailed(e.message);
            logger.error(e);
        }
    } else {
        logger.info('No updates available!');
    }

    logger.debug(' Setting updates-available outputs to ${updatesAvailable}');
    core.setOutput('update-available', updatesAvailable);    

}

run().catch((error) => core.setFailed(error.message));


/*
[DONE] 1. Parse inputs:
    1.1 base-branch from which to check for updates
    1.2 head-branch to use to create PR
    1.3 GH token for auth purposes (to create PRs)
    1.4 Working dir for which to check for dependencies
[DONE] 2. Execute the nom update command within the working directory
[DONE] 3. Check wheater there are modified package*.json files
[DONE] 4. If there are modinfied files
       4.1 Add and commit files to head-branch
       4.2 Create a PR to the base-branch using the octokit API
[DONE] 5. Otherwise, conclude the custom actions
*/
