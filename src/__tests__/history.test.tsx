// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { History } from "@/screens/history";
import type { Paragraph } from "@/types";

const paragraphs: Paragraph[] = [
  { id: "p-1", time: "11:42:18 AM", text: "Finalize the WebSocket reconnect backoff before Friday." },
  { id: "p-2", time: "11:42:04 AM", text: "Order a replacement USB-C cable for the field kit.", matchedCommand: "Order cable" },
];

afterEach(cleanup);

describe("simplified history screen", () => {
  it("renders all paragraph texts and times", () => {
    render(<History paragraphs={paragraphs} onExport={() => {}} />);
    expect(screen.getByText(paragraphs[0].text)).toBeInTheDocument();
    expect(screen.getByText(paragraphs[1].text)).toBeInTheDocument();
    expect(screen.getByText("11:42:18 AM")).toBeInTheDocument();
    expect(screen.getByText("11:42:04 AM")).toBeInTheDocument();
  });

  it("filters paragraphs case-insensitively by substring", () => {
    render(<History paragraphs={paragraphs} onExport={() => {}} />);
    const search = screen.getByRole("searchbox", { name: /search transcripts/i });

    fireEvent.change(search, { target: { value: "websocket" } });
    expect(screen.getByText(paragraphs[0].text)).toBeInTheDocument();
    expect(screen.queryByText(paragraphs[1].text)).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "USB-C" } });
    expect(screen.queryByText(paragraphs[0].text)).not.toBeInTheDocument();
    expect(screen.getByText(paragraphs[1].text)).toBeInTheDocument();
  });

  it("shows a no-match message with the trimmed query", () => {
    render(<History paragraphs={paragraphs} onExport={() => {}} />);
    const search = screen.getByRole("searchbox", { name: /search transcripts/i });

    fireEvent.change(search, { target: { value: "  zzz-not-there  " } });

    expect(screen.getByText('No paragraphs match "zzz-not-there"')).toBeInTheDocument();
    expect(screen.queryByText(paragraphs[0].text)).not.toBeInTheDocument();
    expect(screen.queryByText(paragraphs[1].text)).not.toBeInTheDocument();
  });

  it("shows the empty state when there are no paragraphs", () => {
    render(<History paragraphs={[]} onExport={() => {}} />);
    expect(screen.getByText("No paragraphs yet")).toBeInTheDocument();
  });

  it("calls onExport when Export is clicked", () => {
    const onExport = vi.fn();
    render(<History paragraphs={paragraphs} onExport={onExport} />);

    fireEvent.click(screen.getByRole("button", { name: /export/i }));

    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it("does not render session titles, checkboxes, delete buttons, or date filters", () => {
    const { container } = render(<History paragraphs={paragraphs} onExport={() => {}} />);

    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /delete/i })).not.toBeInTheDocument();
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    expect(container.querySelectorAll('input[type="date"]')).toHaveLength(0);
    expect(screen.queryByText(/session/i)).not.toBeInTheDocument();
    // Only the search field and Export button are interactive.
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getAllByRole("searchbox")).toHaveLength(1);
  });
});
