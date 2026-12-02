import React from "react";
import "./SkillGapAnalysis.css";

const SkillGapAnalysis = ({ analysis }) => {
  if (!analysis) {
    return null;
  }

  const sections = [
    {
      title: "Matched Skills",
      description: "Skills supported by your resume",
      skills: analysis.matchedSkills || [],
      color: "#16a34a",
    },
    {
      title: "Partially Matched Skills",
      description: "Skills that need stronger evidence",
      skills: analysis.partialSkills || [],
      color: "#d97706",
    },
    {
      title: "Missing Skills",
      description: "Skills to work on for this job",
      skills: analysis.missingSkills || [],
      color: "#dc2626",
    },
  ];

  return (
    <section className="skill-analysis">
      <h2>Explainable Skill Gap Analysis</h2>

      {analysis.summary && (
        <p className="skill-analysis-summary">{analysis.summary}</p>
      )}

      <div className="skill-analysis-grid">
        {sections.map((section) => (
          <div className="skill-analysis-card" key={section.title}>
            <h3 style={{ color: section.color }}>{section.title}</h3>

            <p>{section.description}</p>

            {section.skills.length === 0 ? (
              <p>No skills listed.</p>
            ) : (
              section.skills.map((item, index) => (
                <div
                  className="skill-analysis-item"
                  key={`${item.skill}-${index}`}
                >
                  <h4>{item.skill}</h4>

                  {item.evidence && (
                    <p>
                      <strong>Evidence:</strong> {item.evidence}
                    </p>
                  )}

                  {item.reason && (
                    <p>
                      <strong>Reason:</strong> {item.reason}
                    </p>
                  )}

                  {item.recommendation && (
                    <p>
                      <strong>Recommendation:</strong> {item.recommendation}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default SkillGapAnalysis;
