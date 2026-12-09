const core = require('@actions/core');
const { exec } = require('@actions/exec');

const validateBranchName = ({ branchName }) => /^[a-zA-Z0-9_\-\.\/]+$/.test(branchName);
const validateDirectoryName = ({ dirName }) => /^[a-zA-Z0-9_\-\.\/]+$/.test(dirName);

async function run() {
    const baseBranch = core.getInput('base-branch');
    const targetBranch = core.getInput('target-branch');
    const ghToken = core.getInput('gh-token');
    const workingDir = core .getInput('working-directory');
    const debug = core.getBooleanInput('debug');

    core.setSecret(ghToken);

if (!validateBranchName({ branchName: baseBranch })) {
        core.setFailed('Invalid base branch name. Branch names should not include spaces or special characters')
        return;
}

if (!validateBranchName({ branchName: targetBranch })) {
        core.setFailed('Invalid base branch name. Branch names should not include spaces or special characters')
        return;
}

if (!validateDirectoryName({ branchName: workingDir })) {
        core.setFailed('Invalid working directory name. Branch names should not include spaces or special characters')
        return;
}

core.info(' [js-dependency-update] : base branch is ${baseBranch}');
core.info(' [js-dependency-update] : target branch is ${targetBranch}');
core.info(' [js-dependency-update] : working dir is ${workingDir');

await exec.exec('npm update', [], {
    cwd: workingDir
});

const gitStatus = await exec.getExecOutput('git status -s package*.json', [], {

});

if(gitStatus.stdout.lenght > 0) {
    core.info('[js-dependency-update] : There are updates available!')
} else {
   
core.info('[js-dependency-update] : No updates available!')
}

/*
1. Parse inputs:
    1.1 base-branch from which to check for updates
    1.2 target-branch to use to create PR
    1.3 GH token for auth purposes (to create PRs)
    1.4 Working dir for which to check for dependencies
2. Execute the nom update command within the working directory
3. Check wheater there are modified package*.json files
4. Iif there are modinfied files
    4.1 Add and commit files to target-branch
    4.2 Create a PR to the base-branch using the octokit API
5. Otherwise, conclude the custom actions

/*    
            
    core.info('I am a custom JS action');
}

run()