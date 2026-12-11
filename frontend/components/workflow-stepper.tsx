const suitableSteps = [
  "Suitable",
  "Available for NGO",
  "Accepted",
  "Picked up",
  "Distributed",
];

const recoverySteps = ["Unsuitable", "Recovery referred", "Recovered"];

function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="workflow-steps">
      {steps.map((step, index) => (
        <li className="workflow-step" key={step}>
          <span className="workflow-step-number" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

export function WorkflowStepper() {
  return (
    <div className="workflow-diagram">
      <ol className="workflow-steps workflow-common-steps">
        {["Donor lists", "Pending inspection", "Inspector review"].map(
          (step, index) => (
            <li className="workflow-step" key={step}>
              <span className="workflow-step-number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{step}</span>
            </li>
          ),
        )}
      </ol>
      <div className="workflow-branches">
        <section className="workflow-branch workflow-branch-suitable">
          <h3>Suitable for people</h3>
          <StepList steps={suitableSteps} />
        </section>
        <section className="workflow-branch workflow-branch-recovery">
          <h3>Unsuitable for people</h3>
          <StepList steps={recoverySteps} />
        </section>
      </div>
      <p className="workflow-footnote">
        Only an authorized human inspector records suitability. AI is decision
        support only and never certifies food as safe.
      </p>
    </div>
  );
}
