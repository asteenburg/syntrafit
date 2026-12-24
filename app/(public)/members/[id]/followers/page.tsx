import PublicFollowList from "@/components/members/PublicFollowList";

export default async function PublicMemberFollowersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <PublicFollowList memberId={id} listType="followers" />;
}
