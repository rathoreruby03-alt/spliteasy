
import { Users } from "lucide-react";
import { formatCurrency } from "../utils/calculations";

const colors = [
  "avatar-green",
  "avatar-orange",
  "avatar-blue",
  "avatar-purple",
  "avatar-pink",
  "avatar-teal",
];

export default function MembersPanel({ members, balances }) {
  return (
    <section className="panel members-panel">
      <div className="panel-heading">
        <div>
          <h2>Group members</h2>
          <p>People sharing this group's expenses</p>
        </div>
        <span className="count-pill">{members.length} / 6</span>
      </div>

      <div className="member-list">
        {members.map((member, index) => {
          const balance = balances.find(
            (item) => item._id === member._id
          );

          const amount = balance?.balance || 0;
          const positive = amount >= -0.005;

          return (
            <div className="member-row" key={member._id}>
              <div className={`avatar ${colors[index % colors.length]}`}>
                {member.name.slice(0, 2).toUpperCase()}
              </div>

              <div className="member-info">
                <strong>{member.name}</strong>
                <small>
                  Paid {formatCurrency(balance?.paid || 0)}
                </small>
              </div>

              <div
                className={`member-balance ${
                  positive ? "positive" : "negative"
                }`}
              >
                {positive ? "+" : "−"}
                {formatCurrency(Math.abs(amount))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="member-footnote">
        <Users size={14} />
        {members.length} people sharing this group's expenses
      </div>
    </section>
  );
}
